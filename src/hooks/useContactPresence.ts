import { useEffect, useState } from 'react';
import {
  canWatchPresence,
  type PresenceState,
  type PrivacySettings,
} from '../lib/presence';
import {
  subscribePresence,
  subscribePrivacySettings,
} from '../modules/presence/presence.service';
import { useMyPrivacySettings } from './usePrivacySettings';

/**
 * Presença do contato do chat 1:1 (FR-PRS-001). `isChatOpen`: contato, sem
 * bloqueio e conversa aberta; fora disso não lê nada. Leitura negada ou com
 * erro (contato removido, bloqueio, o outro desligou) só esconde o subtítulo:
 * tenta de novo quando uma das preferências muda ou o chat é reaberto.
 */
export function useContactPresence(
  contactId: string,
  isChatOpen: boolean,
): PresenceState | null {
  const myResult = useMyPrivacySettings();
  const mySettings = myResult.status === 'ready' ? myResult.data : null;
  const [theirSettings, setTheirSettings] = useState<PrivacySettings | null>(
    null,
  );
  const [presence, setPresence] = useState<PresenceState | null>(null);

  useEffect(() => {
    setTheirSettings(null);
    if (!isChatOpen) {
      return undefined;
    }
    return subscribePrivacySettings(contactId, setTheirSettings, () =>
      setTheirSettings(null),
    );
  }, [contactId, isChatOpen]);

  const isWatching = canWatchPresence({
    isChatOpen,
    mySettings,
    theirSettings,
  });
  // Qualquer mudança de preferência fecha e reabre a leitura da presença.
  const myVersion = mySettings?.updatedAt;
  const theirVersion = theirSettings?.updatedAt;

  useEffect(() => {
    setPresence(null);
    if (!isWatching) {
      return undefined;
    }
    return subscribePresence(contactId, setPresence, () => setPresence(null));
  }, [contactId, isWatching, myVersion, theirVersion]);

  return isWatching ? presence : null;
}
