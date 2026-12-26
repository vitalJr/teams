import { get, ref, serverTimestamp, update } from 'firebase/database';
import { db } from '../../config/firebase';
import { isPermissionDenied } from '../../lib/errors';
import { isGroupChatId, peerUid } from '../../lib/keys';
import {
  buildDeleteForAllUpdate,
  canDeleteForAll,
} from '../../lib/message-delete';
import { readActiveRecipients } from '../groups/group.service';
import { MessageSchema } from './chat.schema';

export type DeleteForAllInput = {
  uid: string;
  chatId: string;
  message: { id: string; senderUid: string; type: string; createdAt: number };
  /** A mensagem pode ser a última do meu resumo: as prévias também mudam. */
  isLast: boolean;
  /** Os outros participantes ativos (1:1: o outro; grupo: membros sem `leftAt`). */
  recipients: readonly string[];
  /** Hora do servidor estimada no aparelho, para conferir o prazo antes de regravar. */
  serverNow: () => number;
};

/**
 * Releitura depois de uma recusa (W15): a mensagem continua apagável? A
 * prévia vai para todos os ativos de agora só se o meu resumo ainda aponta
 * para ela; senão, para ninguém (os envios atômicos mantêm todos os ativos
 * na mesma última mensagem, rules-design §22.1 D5). `null`: não regravar.
 */
async function readRetrySummaryUids(
  input: DeleteForAllInput,
): Promise<string[] | null> {
  const { uid, chatId, message, serverNow } = input;
  const [stored, myLast] = await Promise.all([
    get(ref(db, `messages/${chatId}/${message.id}`)),
    get(ref(db, `conversations/${uid}/${chatId}/lastMessageId`)),
  ]);
  const parsed = MessageSchema.safeParse(stored.val());
  const isStillDeletable =
    parsed.success &&
    canDeleteForAll(parsed.data, {
      myUid: uid,
      serverNow: serverNow(),
      isReadOnly: false,
    });
  if (!isStillDeletable) {
    return null;
  }
  if (myLast.val() !== message.id) {
    return [];
  }
  const recipients = isGroupChatId(chatId)
    ? await readActiveRecipients(uid, chatId)
    : [peerUid(chatId, uid)].filter(other => other !== undefined);
  return recipients === null ? null : [uid, ...recipients];
}

/**
 * W15 num único `update` (mensagem, anexo e prévias juntos). Negado: relê a
 * mensagem, o meu resumo e os ativos e regrava **uma vez** só se ela continua
 * apagável, com as prévias de todos os ativos (nunca só a minha num grupo).
 * Uma recusa de verdade (prazo, somente leitura) custa uma gravação só.
 */
export async function writeDeleteForAll(
  input: DeleteForAllInput,
): Promise<void> {
  const { uid, chatId, message, isLast, recipients } = input;
  const write = (summaryUids: readonly string[]) =>
    update(
      ref(db),
      buildDeleteForAllUpdate({
        chatId,
        message,
        summaryUids,
        serverTimestamp: serverTimestamp(),
      }),
    );
  try {
    await write(isLast ? [uid, ...recipients] : []);
    return;
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
    const summaryUids = await readRetrySummaryUids(input);
    if (summaryUids === null) {
      throw error;
    }
    await write(summaryUids);
  }
}
