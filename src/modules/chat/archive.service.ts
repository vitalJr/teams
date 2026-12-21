import { ref, remove, serverTimestamp, set } from 'firebase/database';
import { db } from '../../config/firebase';
import { chatIdFor } from '../../lib/keys';

const archivedAtPath = (uid: string, peerUid: string) =>
  `conversations/${uid}/${chatIdFor(uid, peerUid)}/archivedAt`;

/** W18 — arquivar: `archivedAt` = horário do servidor. */
export function archiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return set(ref(db, archivedAtPath(uid, peerUid)), serverTimestamp());
}

/** W18 — desarquivar e "Desfazer": remove `archivedAt`. */
export function unarchiveConversation(
  uid: string,
  peerUid: string,
): Promise<void> {
  return remove(ref(db, archivedAtPath(uid, peerUid)));
}
