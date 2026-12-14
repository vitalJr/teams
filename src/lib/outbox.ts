/**
 * Fila de envio em memória (envio otimista). O item fica pendente desde o
 * `enqueue` até o servidor confirmar a gravação. Sem conexão, o item fica
 * retido aqui, e não no SDK, para que "Apagar" possa cancelá-lo de verdade
 * (Q-DLV-9). Com conexão, os itens são entregues ao SDK na ordem em que
 * entraram, e o Realtime Database os aplica nessa mesma ordem (FR-DLV-004).
 * Só vive enquanto o app está aberto (S-DLV-1).
 */

/** Estado de um item visto pela tela. */
export type OutboxStatus = 'sending' | 'failed';

export type OutboxEntry<T> = {
  item: T;
  status: OutboxStatus;
  /** Erro da recusa; `null` quando só passou do tempo-limite. */
  rejection: unknown;
  /** "Tentar de novo": não vale para a recusa definitiva (ex.: permissão). */
  canRetry: boolean;
  /** "Apagar": só o que ainda não foi entregue ao SDK (Q-DLV-10). */
  canDelete: boolean;
};

export type OutboxState<T> = {
  /** Itens ainda sem confirmação do servidor, na ordem de envio. */
  entries: readonly OutboxEntry<T>[];
};

export type Outbox<T> = {
  enqueue: (item: T) => void;
  /** Volta um item com falha a "enviando", com o mesmo id (FR-DLV-003). */
  retry: (id: string) => void;
  /** Tira do aparelho um item com falha que ainda não foi entregue ao SDK. */
  remove: (id: string) => void;
  /** Avisa se há conexão: só com conexão os itens são entregues ao SDK. */
  setConnected: (isConnected: boolean) => void;
  getState: () => OutboxState<T>;
  subscribe: (listener: () => void) => () => void;
  /**
   * Esquece tudo, sem erro (ex.: fim da sessão). O que não foi entregue não é
   * mais gravado; o resultado do que já foi entregue é ignorado.
   */
  clear: () => void;
};

type OutboxOptions<T, C> = {
  /** Etapa assíncrona antes de gravar (ex.: ler o perfil). Roda um item por vez, na ordem da fila. */
  prepare: (item: T) => Promise<C>;
  /**
   * Inicia a gravação de forma síncrona (antes de qualquer `await`) e resolve
   * quando o servidor confirma. Não espera a confirmação para iniciar a próxima.
   */
  write: (item: T, context: C) => Promise<void>;
  /**
   * O item já está no servidor com o mesmo autor? Só é chamado quando nenhuma
   * gravação dele está pendente no SDK (S-DLV-7). Erro conta como "não".
   */
  isOnServer: (item: T) => Promise<boolean>;
  /** Recusa que não adianta repetir (ex.: permissão): sem "Tentar de novo". */
  isFinalRejection: (error: unknown) => boolean;
  /** Avisado quando um item falha de vez (recusa final que não estava no servidor). */
  onFinalRejection?: (item: T) => void;
  /** Tempo sem confirmação até virar "falhou" (BR-DLV-002). */
  failAfterMs: number;
};

/**
 * Onde o item está: retido no app (`held`), preparando ou conferindo no
 * servidor (`preparing`), entregue ao SDK sem resposta (`handed`) ou com a
 * gravação recusada (`settled`).
 */
type Stage = 'held' | 'preparing' | 'handed' | 'settled';

type OutboxRecord<T> = {
  item: T;
  stage: Stage;
  status: OutboxStatus;
  rejection: unknown;
  isFinalRejection: boolean;
  /** Já houve uma gravação: antes de gravar de novo, confere no servidor. */
  wasWritten: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
};

/** O que o menu da mensagem com falha oferece (FR-DLV-003, Q-DLV-10). */
export function failureActions(record: {
  stage: Stage;
  status: OutboxStatus;
  isFinalRejection: boolean;
}): { canRetry: boolean; canDelete: boolean } {
  const isFailed = record.status === 'failed';
  return {
    canRetry: isFailed && !record.isFinalRejection,
    canDelete: isFailed && record.stage !== 'handed',
  };
}

function toEntry<T>(record: OutboxRecord<T>): OutboxEntry<T> {
  return {
    item: record.item,
    status: record.status,
    rejection: record.rejection,
    ...failureActions(record),
  };
}

export function createOutbox<T extends { id: string }, C>({
  prepare,
  write,
  isOnServer,
  isFinalRejection,
  onFinalRejection,
  failAfterMs,
}: OutboxOptions<T, C>): Outbox<T> {
  let records: OutboxRecord<T>[] = [];
  let state: OutboxState<T> = { entries: [] };
  let isConnected = false;
  let isPumping = false;
  const listeners = new Set<() => void>();

  const publish = () => {
    state = { entries: records.map(toEntry) };
    listeners.forEach(listener => listener());
  };
  // Fora da lista = apagado ou descartado por `clear`: nada mais acontece com ele.
  const isTracked = (record: OutboxRecord<T>) => records.includes(record);
  const findRecord = (id: string) =>
    records.find(record => record.item.id === id);

  const drop = (record: OutboxRecord<T>) => {
    clearTimeout(record.timer);
    records = records.filter(other => other !== record);
    publish();
  };
  const confirm = (record: OutboxRecord<T>) => {
    if (isTracked(record)) {
      drop(record);
    }
  };
  const fail = (record: OutboxRecord<T>, error: unknown, isFinal: boolean) => {
    clearTimeout(record.timer);
    record.stage = 'settled';
    record.status = 'failed';
    record.rejection = error;
    record.isFinalRejection = isFinal;
    publish();
  };
  const startTimer = (record: OutboxRecord<T>) => {
    clearTimeout(record.timer);
    record.timer = setTimeout(() => {
      if (isTracked(record) && record.status === 'sending') {
        record.status = 'failed';
        publish();
      }
    }, failAfterMs);
  };
  const checkServer = (record: OutboxRecord<T>) =>
    // Sem resposta do servidor não dá para afirmar que chegou: grava de novo
    // e, se já existia, as regras recusam e a recusa confere de novo.
    isOnServer(record.item).catch(() => false);

  const handleRejection = async (record: OutboxRecord<T>, error: unknown) => {
    if (!isTracked(record)) {
      return;
    }
    record.stage = 'preparing';
    const isFinal = isFinalRejection(error);
    // Um reenvio do SDK de algo que já tinha chegado é recusado pelas regras
    // (só criação): se está lá com o meu id e autor, foi enviada (S-DLV-8).
    if (isFinal && (await checkServer(record))) {
      confirm(record);
      return;
    }
    if (isTracked(record)) {
      fail(record, error, isFinal);
      if (isFinal) {
        onFinalRejection?.(record.item);
      }
    }
  };

  const handOver = async (record: OutboxRecord<T>) => {
    record.stage = 'preparing';
    if (record.wasWritten && (await checkServer(record))) {
      confirm(record);
      return;
    }
    if (!isTracked(record)) {
      return;
    }
    let context: C;
    try {
      context = await prepare(record.item);
    } catch (error) {
      if (isTracked(record)) {
        fail(record, error, false);
      }
      return;
    }
    if (!isTracked(record)) {
      return;
    }
    if (!isConnected) {
      record.stage = 'held';
      return;
    }
    record.stage = 'handed';
    record.wasWritten = true;
    publish();
    write(record.item, context)
      .then(
        () => confirm(record),
        (error: unknown) => handleRejection(record, error),
      )
      .catch(error => console.error(error));
  };

  const nextHeld = () => records.find(record => record.stage === 'held');

  // Entrega um item por vez, na ordem da fila, enquanto houver conexão.
  const pump = async () => {
    if (isPumping) {
      return;
    }
    isPumping = true;
    try {
      let next = nextHeld();
      while (isConnected && next !== undefined) {
        await handOver(next);
        next = nextHeld();
      }
    } finally {
      isPumping = false;
    }
  };
  const startPump = () => {
    pump().catch(error => console.error(error));
  };

  return {
    enqueue: item => {
      const record: OutboxRecord<T> = {
        item,
        stage: 'held',
        status: 'sending',
        rejection: null,
        isFinalRejection: false,
        wasWritten: false,
        timer: undefined,
      };
      records = [...records, record];
      startTimer(record);
      publish();
      startPump();
    },
    retry: id => {
      const record = findRecord(id);
      if (record === undefined || !failureActions(record).canRetry) {
        return;
      }
      record.status = 'sending';
      record.rejection = null;
      startTimer(record);
      // Entregue ao SDK: ele continua tentando; sem nova gravação (Q-DLV-10).
      if (record.stage === 'settled') {
        record.stage = 'held';
      }
      publish();
      startPump();
    },
    remove: id => {
      const record = findRecord(id);
      if (record !== undefined && failureActions(record).canDelete) {
        drop(record);
      }
    },
    setConnected: value => {
      isConnected = value;
      if (value) {
        startPump();
      }
    },
    getState: () => state,
    clear: () => {
      records.forEach(record => clearTimeout(record.timer));
      records = [];
      publish();
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
