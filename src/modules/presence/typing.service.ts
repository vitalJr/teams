import {
  onDisconnect,
  onValue,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import type { Unsubscribe } from '../../lib/realtime';
import type { TypingEntry, TypingWrites } from '../../lib/typing';
import { parseTypingEntries } from './presence.schema';

/** `typing/{chatId}/{uid}`: também a linha `= null` dos envios W11, W12 e W13. */
export const typingPath = (chatId: string, uid: string) =>
  `typing/${chatId}/${uid}`;

/**
 * W27 de `uid` em `chatId`. Começar registra o `onDisconnect` antes de gravar:
 * se a conexão cair entre os dois, nada fica "digitando" para sempre.
 */
export function typingWrites(chatId: string, uid: string): TypingWrites {
  const typingRef = ref(db, typingPath(chatId, uid));
  return {
    start: async () => {
      await onDisconnect(typingRef).remove();
      await set(typingRef, {
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    renew: () => update(typingRef, { updatedAt: serverTimestamp() }),
    stop: async () => {
      await remove(typingRef);
      await onDisconnect(typingRef).cancel();
    },
  };
}

/** Escuta quem digita no chat (nó inteiro, ≤ 20 entradas); negado = erro. */
export function subscribeTyping(
  chatId: string,
  onData: (entries: Record<string, TypingEntry>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `typing/${chatId}`),
    snapshot => onData(parseTypingEntries(snapshot.val())),
    onError,
  );
}
