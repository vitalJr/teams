import { useEffect, useState } from 'react';
import type { PrivacySettings } from '../lib/presence';
import { subscribePrivacySettings } from '../modules/presence/presence.service';

/**
 * Preferências de privacidade do contato do chat 1:1, ao vivo, enquanto
 * `isEnabled`. `null` enquanto carrega, quando a leitura é negada ou com erro.
 */
export function useContactPrivacySettings(
  contactId: string,
  isEnabled: boolean,
): PrivacySettings | null {
  const [settings, setSettings] = useState<PrivacySettings | null>(null);

  useEffect(() => {
    setSettings(null);
    if (!isEnabled) {
      return undefined;
    }
    return subscribePrivacySettings(contactId, setSettings, () =>
      setSettings(null),
    );
  }, [contactId, isEnabled]);

  return settings;
}
