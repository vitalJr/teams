/**
 * Conversas em que as regras recusaram um envio meu (contato desfeito), por
 * conta. Guarda o `createdAt` do contato que eu tinha na hora da recusa
 * (`null` se não tinha): a conversa só volta a aceitar mensagens com um
 * contato novo, sem comparar relógios (FR-CON-001). Fica só na memória do app.
 */

/** Recusas por `{uid}/{chatId}`; o valor é o `createdAt` do contato na hora. */
export type SendRejectionsSnapshot = ReadonlyMap<string, number | null>;

export type SendRejections = {
  record: (
    uid: string,
    chatId: string,
    contactCreatedAt: number | null,
  ) => void;
  /** Esquece tudo (sair da conta). */
  clear: () => void;
  getSnapshot: () => SendRejectionsSnapshot;
  subscribe: (listener: () => void) => () => void;
};

export const sendRejectionKey = (uid: string, chatId: string) =>
  `${uid}/${chatId}`;

export function createSendRejections(): SendRejections {
  let snapshot: SendRejectionsSnapshot = new Map();
  const listeners = new Set<() => void>();

  const publish = (next: SendRejectionsSnapshot) => {
    snapshot = next;
    listeners.forEach(listener => listener());
  };

  return {
    record: (uid, chatId, contactCreatedAt) => {
      const key = sendRejectionKey(uid, chatId);
      if (snapshot.get(key) === contactCreatedAt && snapshot.has(key)) {
        return;
      }
      publish(new Map(snapshot).set(key, contactCreatedAt));
    },
    clear: () => {
      if (snapshot.size > 0) {
        publish(new Map());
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
