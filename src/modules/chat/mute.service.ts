import { ref, remove, serverTimestamp, set } from 'firebase/database';
import { db } from '../../config/firebase';

const mutedAtPath = (uid: string, chatId: string) =>
  `conversations/${uid}/${chatId}/mutedAt`;

/** W50 — silenciar: `mutedAt` = horário do servidor (1:1 ou grupo). */
export function muteChat(uid: string, chatId: string): Promise<void> {
  return set(ref(db, mutedAtPath(uid, chatId)), serverTimestamp());
}

/** W50 — reativar avisos: remove `mutedAt`. */
export function unmuteChat(uid: string, chatId: string): Promise<void> {
  return remove(ref(db, mutedAtPath(uid, chatId)));
}
