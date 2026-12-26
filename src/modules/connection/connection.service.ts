import { onValue, ref } from 'firebase/database';
import { db } from '../../config/firebase';
import type { Unsubscribe } from '../../lib/realtime';
import { ConnectedSchema, ServerTimeOffsetSchema } from './connection.schema';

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

/**
 * Escuta a diferença entre o relógio do servidor e o do aparelho, para os
 * prazos conferidos no app (BR-MSG-001). Valor inesperado conta como 0.
 */
export function subscribeServerTimeOffset(
  onChange: (offsetMs: number) => void,
): Unsubscribe {
  return onValue(ref(db, '.info/serverTimeOffset'), snapshot => {
    const parsed = ServerTimeOffsetSchema.safeParse(snapshot.val());
    onChange(parsed.success ? parsed.data : 0);
  });
}
