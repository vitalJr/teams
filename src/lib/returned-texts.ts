/**
 * Texto devolvido (FR-DLV-005): ao sair da conta, o texto da última mensagem
 * pendente de cada conversa fica só na memória do app, por conta e conversa
 * (BR-DLV-005, BR-DLV-007). Nunca vai para o disco nem para o log.
 */

/** O mínimo de uma mensagem pendente para guardar e conferir o texto devolvido. */
export type ReturnedMessage = {
  id: string;
  chatId: string;
  senderUid: string;
  text: string;
};

export type ReturnedTexts<T extends ReturnedMessage> = {
  /**
   * Guarda as pendentes de quem saiu, na ordem em que foram escritas: em cada
   * conversa fica só a última (BR-DLV-005).
   */
  keep: (pending: readonly T[]) => void;
  /** Tira o texto devolvido da conversa: só pode ser usado uma vez (BR-DLV-006). */
  take: (uid: string, chatId: string) => T | undefined;
  /** Descarta todos (exclusão da conta, BR-DLV-005, S-DEL-6). */
  clear: () => void;
};

const keyFor = (uid: string, chatId: string) => `${uid}/${chatId}`;

export function createReturnedTexts<
  T extends ReturnedMessage,
>(): ReturnedTexts<T> {
  const byConversation = new Map<string, T>();
  return {
    keep: pending => {
      // Na ordem de escrita: a última de cada conversa substitui as anteriores.
      pending.forEach(message =>
        byConversation.set(keyFor(message.senderUid, message.chatId), message),
      );
    },
    take: (uid, chatId) => {
      const key = keyFor(uid, chatId);
      const message = byConversation.get(key);
      byConversation.delete(key);
      return message;
    },
    clear: () => byConversation.clear(),
  };
}

type ResolveOptions<T> = {
  /** Contato removido, bloqueio ou conta excluída: o texto é descartado. */
  isReadOnly: boolean;
  isConnected: boolean;
  /** A mensagem já está no servidor com o mesmo autor (BR-DLV-008)? */
  isOnServer: (message: T) => Promise<boolean>;
};

/**
 * Texto que vai para o campo, ou `null` quando não há nada a devolver: conversa
 * somente leitura (BR-DLV-006), imagem sem legenda (BR-ATT-008) ou mensagem que
 * já chegou ao servidor (BR-DLV-008). Sem conexão, ou sem resposta da
 * conferência, o texto volta sem conferir e o usuário decide (S-DLV-3).
 */
export async function resolveReturnedText<T extends ReturnedMessage>(
  message: T | undefined,
  { isReadOnly, isConnected, isOnServer }: ResolveOptions<T>,
): Promise<string | null> {
  if (message === undefined || isReadOnly || message.text === '') {
    return null;
  }
  if (!isConnected) {
    return message.text;
  }
  try {
    return (await isOnServer(message)) ? null : message.text;
  } catch {
    // Sem resposta do servidor: igual a estar sem conexão (S-DLV-3).
    return message.text;
  }
}
