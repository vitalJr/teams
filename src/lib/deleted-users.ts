// Ponto único "conta excluída?" (STEP-DEL-01, A27, write-sets "Exclusão de
// conta"): o marcador `deletedUsers/{uid}` lido uma vez por uid e por sessão.
// Positivo fica para sempre (o marcador nunca é apagado); negativo vale para a
// sessão e é renovado pelos gatilhos (listener do chat aberto, envio negado).

/** Nome exibido de toda conta excluída, em toda tela (Q13 = A, S-DEL-4). */
export const DELETED_USER_NAME = 'Usuário excluído';

/** Aviso no lugar do campo de envio e no perfil aberto (FR-DEL-002). */
export const ACCOUNT_DELETED_MESSAGE = 'Esta conta foi excluída.';

/** Linha de falha do envio recusado para uma conta excluída (§9 dos requisitos). */
export const ACCOUNT_DELETED_SEND_REJECTED =
  'Não foi possível enviar. Esta conta foi excluída.';

/**
 * O que se sabe de um uid: `checking` enquanto a leitura não chegou; `failed`
 * se ela falhou (sem conexão ou negada): a tela segue como hoje.
 */
export type DeletedStatus = 'deleted' | 'alive' | 'checking' | 'failed';

export type DeletedUsersSnapshot = ReadonlyMap<string, DeletedStatus>;

/** Lê o marcador no servidor: `true` se existe. Rejeita se a leitura falha. */
export type ReadDeletedMarker = (uid: string) => Promise<boolean>;

export const isMarkedDeleted = (
  snapshot: DeletedUsersSnapshot,
  uid: string,
): boolean => snapshot.get(uid) === 'deleted';

/** Os marcadores de todos os `uids` já foram lidos (ou falharam). */
export const areMarkersSettled = (
  snapshot: DeletedUsersSnapshot,
  uids: readonly string[],
): boolean =>
  uids.every(uid => {
    const status = snapshot.get(uid);
    return status !== undefined && status !== 'checking';
  });

/** A lista sem as pessoas com marcador (sobras de contatos, pedidos e bloqueios). */
export function withoutDeleted<T>(
  items: readonly T[],
  snapshot: DeletedUsersSnapshot,
  uidOf: (item: T) => string,
): T[] {
  return items.filter(item => !isMarkedDeleted(snapshot, uidOf(item)));
}

/** Listas minhas que podem guardar uma sobra de conta excluída (BR-DEL-007). */
export type LeftoverList =
  | 'blocks'
  | 'contacts'
  | 'contactRequests'
  | 'sentRequests';

/** `update` que apaga `{lista}/{eu}/{excluído}` (só a minha entrada). */
export const buildLeftoverCleanup = (
  myUid: string,
  list: LeftoverList,
  deletedUid: string,
): Record<string, null> => ({ [`${list}/${myUid}/${deletedUid}`]: null });

export type DeletedUsers = {
  /** Lê o marcador de cada uid ainda não conferido nesta sessão (ou que falhou). */
  check: (uids: readonly string[]) => void;
  /** Lê de novo, mesmo com o negativo da sessão; resolve `false` se a leitura falha. */
  recheck: (uid: string) => Promise<boolean>;
  /** Valor vindo de um listener do marcador. */
  setMarker: (uid: string, isDeleted: boolean) => void;
  /** Fim da sessão: esquece os negativos; os positivos continuam valendo. */
  clear: () => void;
  getSnapshot: () => DeletedUsersSnapshot;
  subscribe: (listener: () => void) => () => void;
};

export function createDeletedUsers(
  readMarker: ReadDeletedMarker,
): DeletedUsers {
  let snapshot: DeletedUsersSnapshot = new Map();
  // Cada sessão tem a sua: uma leitura que termina depois do `clear` é ignorada.
  let session = 0;
  const listeners = new Set<() => void>();

  const setStatus = (uid: string, status: DeletedStatus) => {
    const current = snapshot.get(uid);
    // O marcador nunca é apagado: nada desfaz um positivo.
    if (current === status || current === 'deleted') {
      return;
    }
    snapshot = new Map(snapshot).set(uid, status);
    listeners.forEach(listener => listener());
  };

  const read = (uid: string): Promise<boolean> => {
    const readSession = session;
    return readMarker(uid).then(
      isDeleted => {
        if (readSession === session) {
          setStatus(uid, isDeleted ? 'deleted' : 'alive');
        }
        return isDeleted;
      },
      () => {
        if (readSession === session) {
          setStatus(uid, 'failed');
        }
        return false;
      },
    );
  };

  return {
    check: uids => {
      for (const uid of uids) {
        const status = snapshot.get(uid);
        if (status === undefined || status === 'failed') {
          setStatus(uid, 'checking');
          read(uid).catch(() => undefined);
        }
      }
    },
    recheck: uid =>
      snapshot.get(uid) === 'deleted' ? Promise.resolve(true) : read(uid),
    setMarker: (uid, isDeleted) =>
      setStatus(uid, isDeleted ? 'deleted' : 'alive'),
    clear: () => {
      session += 1;
      const positives = new Map(
        [...snapshot].filter(([, status]) => status === 'deleted'),
      );
      if (positives.size !== snapshot.size) {
        snapshot = positives;
        listeners.forEach(listener => listener());
      }
    },
    getSnapshot: () => snapshot,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
