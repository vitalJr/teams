import { ref, remove, serverTimestamp, set } from 'firebase/database';
import { db } from '../../config/firebase';

const pinnedAtPath = (uid: string, chatId: string) =>
  `conversations/${uid}/${chatId}/pinnedAt`;

/** W51 — fixar: `pinnedAt` = horário do servidor (1:1 ou grupo, não arquivada). */
export function pinChat(uid: string, chatId: string): Promise<void> {
  return set(ref(db, pinnedAtPath(uid, chatId)), serverTimestamp());
}

/** W51 — desafixar: remove `pinnedAt`. */
export function unpinChat(uid: string, chatId: string): Promise<void> {
  return remove(ref(db, pinnedAtPath(uid, chatId)));
}
