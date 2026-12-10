import { onValue, ref } from 'firebase/database';
import { db } from '../../config/firebase';
import type { Unsubscribe } from '../../lib/realtime';
import { ConnectedSchema } from './connection.schema';

/**
 * Escuta se o app está conectado ao Realtime Database (D14).
 * Valores inesperados contam como "desconectado".
 */
export function subscribeConnection(
  onChange: (isConnected: boolean) => void,
): Unsubscribe {
  return onValue(ref(db, '.info/connected'), snapshot => {
    const parsed = ConnectedSchema.safeParse(snapshot.val());
    onChange(parsed.success && parsed.data);
  });
}
