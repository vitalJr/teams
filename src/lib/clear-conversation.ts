// "Apagar conversa" (FR-MSG-006, BR-MSG-005, W19).
import { writeIfConnected, type ConnectedWriteResult } from './connected-write';
import { isGroupChatId } from './keys';
import { clearMentionMark } from './mentions';

export const CLEAR_CONVERSATION_LABEL = 'Apagar conversa';

/** `Alert` de screens.md §24.6. */
export const CLEAR_CONVERSATION_CONFIRM = {
  title: 'Apagar conversa?',
  message: 'As mensagens serão apagadas só para você.',
  confirmLabel: 'Apagar',
} as const;

export const CONVERSATION_CLEARED_MESSAGE = 'Conversa apagada.';
export const CLEAR_CONVERSATION_FAILED_MESSAGE =
  'Não foi possível apagar a conversa. Tente de novo.';

/** Espera máxima pela confirmação do servidor (mesmo limite do arquivar). */
export const CLEAR_CONVERSATION_TIMEOUT_MS = 10000;

/**
 * W19 num único `update` na raiz: `clearedAt` do servidor, não lidas zeradas
 * e sempre `archivedAt = null` (apagar também desarquiva, Q-MSG-10 = A).
 * `wasArchived`: o resumo tinha `archivedAt`; desarquivar não refixa, então
 * `pinnedAt` sai junto (BR-PIN-006). Sem arquivar, a fixada continua (Q-PIN-4 = A).
 */
export function buildClearConversationUpdate(
  uid: string,
  chatId: string,
  serverTime: unknown,
  wasArchived = false,
): Record<string, unknown> {
  const summaryPath = `conversations/${uid}/${chatId}`;
  return {
    [`${summaryPath}/clearedAt`]: serverTime,
    [`${summaryPath}/unreadCount`]: 0,
    [`${summaryPath}/archivedAt`]: null,
    ...(wasArchived ? { [`${summaryPath}/pinnedAt`]: null } : {}),
    // Apagar a conversa também tira a marca "@" (W19, BR-MEN-007).
    ...(isGroupChatId(chatId) ? clearMentionMark(uid, chatId) : {}),
  };
}

/**
 * A conversa fica fora das listas enquanto nenhuma mensagem chegou depois de
 * apagada (`clearedAt >= updatedAt`); a próxima mensagem a traz de volta.
 */
export function isCleared(conversation: {
  updatedAt: number;
  clearedAt?: number;
}): boolean {
  return (
    conversation.clearedAt !== undefined &&
    conversation.clearedAt >= conversation.updatedAt
  );
}

export function withoutCleared<
  T extends { updatedAt: number; clearedAt?: number },
>(conversations: readonly T[]): T[] {
  return conversations.filter(conversation => !isCleared(conversation));
}

/** Só as mensagens depois de apagar a conversa (`createdAt > clearedAt`, BR-MSG-005). */
export function afterClearedAt<T extends { createdAt: number }>(
  messages: readonly T[],
  clearedAt: number | undefined,
): readonly T[] {
  if (clearedAt === undefined) {
    return messages;
  }
  return messages.filter(message => message.createdAt > clearedAt);
}

/**
 * Grava o W19 só com conexão no toque (S-MSG-3). `onStarted`: a gravação saiu
 * (a tela já mostra o estado final, L-MSG-1). `onLateFailure`: depois do tempo
 * limite, a gravação na fila foi negada (o SDK desfaz e a conversa volta).
 */
export async function clearConversationIfConnected({
  isConnected,
  clear,
  onStarted,
  onLateFailure,
}: {
  isConnected: boolean;
  clear: () => Promise<void>;
  onStarted: () => void;
  onLateFailure: () => void;
}): Promise<ConnectedWriteResult> {
  let didTimeOut = false;
  const result = await writeIfConnected({
    isConnected,
    timeoutMs: CLEAR_CONVERSATION_TIMEOUT_MS,
    write: () => {
      const clearing = clear();
      onStarted();
      return clearing;
    },
    onSettled: isSaved => {
      if (!isSaved && didTimeOut) {
        onLateFailure();
      }
    },
  });
  didTimeOut = result === 'timeout';
  return result;
}
