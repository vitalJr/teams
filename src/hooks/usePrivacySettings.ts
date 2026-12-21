import { useCallback } from 'react';
import type { PrivacySettings } from '../lib/presence';
import { subscribePrivacySettings } from '../modules/presence/presence.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type SubscriptionResult } from './useSubscription';

/** As minhas preferências de privacidade (`privacySettings/me`), ao vivo. */
export function useMyPrivacySettings(): SubscriptionResult<PrivacySettings> {
  const { uid } = useCurrentUser();
  const subscribe = useCallback(
    (
      onData: (settings: PrivacySettings) => void,
      onError: (error: Error) => void,
    ) => subscribePrivacySettings(uid, onData, onError),
    [uid],
  );
  return useSubscription(subscribe);
}
