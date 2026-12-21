/**
 * Conversas com arquivar/desarquivar em andamento e o estado mostrado delas
 * (o anterior). O SDK aplica a gravação no aparelho antes do servidor; a lista
 * só muda quando a gravação de fato termina (W18, S-MSG-3).
 */
export function createPendingArchive() {
  let shown: ReadonlyMap<string, boolean> = new Map();
  const listeners = new Set<() => void>();

  const publish = (next: ReadonlyMap<string, boolean>) => {
    shown = next;
    listeners.forEach(listener => listener());
  };

  return {
    /** Mantém `chatId` mostrado como `wasArchived` até `finish`. */
    start: (chatId: string, wasArchived: boolean) =>
      publish(new Map(shown).set(chatId, wasArchived)),
    finish: (chatId: string) => {
      if (!shown.has(chatId)) {
        return;
      }
      const next = new Map(shown);
      next.delete(chatId);
      publish(next);
    },
    getSnapshot: (): ReadonlyMap<string, boolean> => shown,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type PendingArchive = ReturnType<typeof createPendingArchive>;
