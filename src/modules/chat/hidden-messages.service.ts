import { onValue, ref, update } from 'firebase/database';
import { db } from '../../config/firebase';
import { buildHideMessageUpdate } from '../../lib/hidden-messages';
import { chatIdFor } from '../../lib/keys';
import type { Unsubscribe } from '../../lib/realtime';
import { HiddenMessagesSchema } from './chat.schema';

const NO_HIDDEN_MESSAGES: ReadonlySet<string> = new Set();

/**
 * Escuta os ids das mensagens que apaguei para mim na conversa com
 * `partnerUid` (um listener por chat aberto, W16). Valor inválido = nenhuma.
 */
export function subscribeHiddenMessages(
  uid: string,
  partnerUid: string,
  onData: (hiddenIds: ReadonlySet<string>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeHiddenChatMessages(
    uid,
    chatIdFor(uid, partnerUid),
    onData,
    onError,
  );
}

/** O mesmo de `subscribeHiddenMessages`, pelo id da conversa (também grupos). */
export function subscribeHiddenChatMessages(
  uid: string,
  chatId: string,
  onData: (hiddenIds: ReadonlySet<string>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `hiddenMessages/${uid}/${chatId}`),
    snapshot => {
      const parsed = HiddenMessagesSchema.safeParse(snapshot.val());
      onData(
        parsed.success ? new Set(Object.keys(parsed.data)) : NO_HIDDEN_MESSAGES,
      );
    },
    onError,
  );
}

/**
 * W16 — "Apagar para mim" (FR-MSG-004). Quem chama confere a conexão antes
 * (S-MSG-3) e não oferece a ação para uma mensagem já escondida.
 */
export function hideMessageForMe({
  uid,
  partnerUid,
  messageId,
  summaryLastMessageId,
}: {
  uid: string;
  partnerUid: string;
  messageId: string;
  /** `lastMessageId` do meu resumo; `null` sem resumo. */
  summaryLastMessageId: string | null;
}): Promise<void> {
  return hideChatMessageForMe({
    uid,
    chatId: chatIdFor(uid, partnerUid),
    messageId,
    summaryLastMessageId,
  });
}

/** W16 pelo id da conversa (1:1 ou grupo; vale para mensagens de sistema, BR-MSG-007). */
export function hideChatMessageForMe(input: {
  uid: string;
  chatId: string;
  messageId: string;
  summaryLastMessageId: string | null;
}): Promise<void> {
  return update(ref(db), buildHideMessageUpdate(input));
}
