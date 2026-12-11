/**
 * Fila de envio em memória (envio otimista). O item fica pendente desde o
 * `enqueue` até o servidor confirmar a gravação. As gravações começam na ordem
 * em que os itens entraram, e o Realtime Database as aplica nessa mesma ordem,
 * inclusive as que ficaram na fila sem conexão (FR-DLV-004). Só vive enquanto o
 * app está aberto (S-DLV-1).
 */

export type OutboxFailure<T> = { item: T; error: unknown };

export type OutboxState<T> = {
  /** Itens ainda sem confirmação do servidor, na ordem de envio. */
  pending: readonly T[];
  /** A última gravação recusada; limpa no próximo envio. */
  lastFailure: OutboxFailure<T> | null;
};

export type Outbox<T> = {
  enqueue: (item: T) => void;
  getState: () => OutboxState<T>;
  subscribe: (listener: () => void) => () => void;
  /**
   * Esquece tudo, sem erro (ex.: fim da sessão). O que ainda não começou a ser
   * gravado não é mais gravado; o resultado do que já começou é ignorado.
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
};

export function createOutbox<T extends { id: string }, C>({
  prepare,
  write,
}: OutboxOptions<T, C>): Outbox<T> {
  let state: OutboxState<T> = { pending: [], lastFailure: null };
  const listeners = new Set<() => void>();
  // Garante que cada gravação começa depois que a anterior começou.
  let issued: Promise<void> = Promise.resolve();

  const setState = (next: OutboxState<T>) => {
    state = next;
    listeners.forEach(listener => listener());
  };
  // Fora da lista = descartado por `clear`: nada mais acontece com ele.
  const isQueued = (item: T) =>
    state.pending.some(pending => pending.id === item.id);
  const withoutItem = (item: T) =>
    state.pending.filter(pending => pending.id !== item.id);
  const confirm = (item: T) => {
    if (isQueued(item)) {
      setState({ ...state, pending: withoutItem(item) });
    }
  };
  const fail = (item: T, error: unknown) => {
    if (isQueued(item)) {
      setState({ pending: withoutItem(item), lastFailure: { item, error } });
    }
  };

  const issue = async (item: T) => {
    if (!isQueued(item)) {
      return;
    }
    let context: C;
    try {
      context = await prepare(item);
    } catch (error) {
      fail(item, error);
      return;
    }
    if (!isQueued(item)) {
      return;
    }
    write(item, context).then(
      () => confirm(item),
      (error: unknown) => fail(item, error),
    );
  };

  return {
    enqueue: item => {
      setState({ pending: [...state.pending, item], lastFailure: null });
      issued = issued.then(() => issue(item));
    },
    getState: () => state,
    clear: () => setState({ pending: [], lastFailure: null }),
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
