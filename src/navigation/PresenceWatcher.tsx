import { useEffect } from 'react';
import { startPresence } from '../modules/presence/presence.service';

/** Liga a minha presença (online / visto por último) à sessão logada. Não desenha nada. */
export function PresenceWatcher({ uid }: { uid: string }) {
  useEffect(() => startPresence(uid), [uid]);
  return null;
}
