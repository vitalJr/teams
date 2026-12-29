import { useCallback, useMemo } from 'react';
import type { RichProfile } from '../lib/rich-profile';
import { subscribeSocialProfile } from '../modules/social/social-profile.service';
import { useGuardedSubscription } from './useGuardedSubscription';
import type { SubscriptionResult } from './useSubscription';

/** Perfil rico lido, ou `denied` quando as regras cancelaram o listener. */
export type SocialProfileData =
  | { access: 'allowed'; profile: RichProfile | null }
  | { access: 'denied' };

/**
 * Perfil rico de `uid`, ao vivo (A31). `isEnabled` falso não liga o listener
 * (ex.: quem não é contato).
 */
export function useSocialProfile(
  uid: string,
  isEnabled = true,
): SubscriptionResult<SocialProfileData> {
  const guarded = useGuardedSubscription(
    useCallback(
      (
        onData: (profile: RichProfile | null) => void,
        onError: (error: Error) => void,
      ) => subscribeSocialProfile(uid, onData, onError),
      [uid],
    ),
    isEnabled,
  );
  return useMemo(() => {
    if (guarded.status !== 'ready') {
      return guarded;
    }
    const data: SocialProfileData =
      guarded.data.access === 'allowed'
        ? { access: 'allowed', profile: guarded.data.value }
        : { access: 'denied' };
    return { ...guarded, data };
  }, [guarded]);
}
