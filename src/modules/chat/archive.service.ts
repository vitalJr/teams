import { ref, remove, serverTimestamp, set } from 'firebase/database';
import { db } from '../../config/firebase';
import { chatIdFor } from '../../lib/keys';

const archivedAtPath = (uid: string, chatId: string) =>
  `conversations/${uid}/${chatId}/archivedAt`;

/** W18 — arquivar: `archivedAt` = horário do servidor. */
export function archiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return archiveChat(uid, chatIdFor(uid, peerUid));
}

/** W18 pelo id da conversa (1:1 ou grupo). */
export function archiveChat(uid: string, chatId: string): Promise<void> {
  return set(ref(db, archivedAtPath(uid, chatId)), serverTimestamp());
}

/** W18 — desarquivar e "Desfazer": remove `archivedAt`. */
export function unarchiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return unarchiveChat(uid, chatIdFor(uid, peerUid));
}

/** W18 (desarquivar) pelo id da conversa (1:1 ou grupo). */
export function unarchiveChat(uid: string, chatId: string): Promise<void> {
  return remove(ref(db, archivedAtPath(uid, chatId)));
}
