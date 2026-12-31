/**
 * Conversas com arquivar/desarquivar em andamento e o estado mostrado delas
 * (o anterior). O SDK aplica a gravação no aparelho antes do servidor; a lista
 * só muda quando a gravação de fato termina (W18, S-MSG-3).
 */
export function createPendingArchive<T = boolean>() {
  let shown: ReadonlyMap<string, T> = new Map();
  const listeners = new Set<() => void>();

  const publish = (next: ReadonlyMap<string, T>) => {
    shown = next;
    listeners.forEach(listener => listener());
  };

  return {
    /** Mantém `chatId` mostrado como `previous` até `finish` (o estado anterior à gravação). */
    start: (chatId: string, previous: T) =>
      publish(new Map(shown).set(chatId, previous)),
    finish: (chatId: string) => {
      if (!shown.has(chatId)) {
        return;
      }
      const next = new Map(shown);
      next.delete(chatId);
      publish(next);
    },
    getSnapshot: (): ReadonlyMap<string, T> => shown,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type PendingArchive = ReturnType<typeof createPendingArchive>;
