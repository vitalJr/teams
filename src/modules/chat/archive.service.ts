import { ref, serverTimestamp, update } from 'firebase/database';
import { db } from '../../config/firebase';
import { chatIdFor } from '../../lib/keys';

/** W18 — arquivar: `archivedAt` = horário do servidor; também desafixa (BR-PIN-006). */
export function archiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return archiveChat(uid, chatIdFor(uid, peerUid));
}

/**
 * W18 pelo id da conversa (1:1 ou grupo): `pinnedAt` sai na mesma gravação,
 * mesmo se não estava fixada; desarquivar não refixa (Q-PIN-2 = A).
 */
export function archiveChat(uid: string, chatId: string): Promise<void> {
  return update(ref(db, `conversations/${uid}/${chatId}`), {
    archivedAt: serverTimestamp(),
    pinnedAt: null,
  });
}

/** W18 — desarquivar e "Desfazer": remove `archivedAt` e `pinnedAt` (não refixa, BR-PIN-006). */
export function unarchiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return unarchiveChat(uid, chatIdFor(uid, peerUid));
}

/**
 * W18 (desarquivar) pelo id da conversa (1:1 ou grupo). `pinnedAt` sai junto:
 * uma versão antiga do app arquiva sem desafixar, e a conversa não pode
 * voltar fixada ao desarquivar (Q-PIN-2 = A).
 */
export function unarchiveChat(uid: string, chatId: string): Promise<void> {
  return update(ref(db, `conversations/${uid}/${chatId}`), {
    archivedAt: null,
    pinnedAt: null,
  });
}
