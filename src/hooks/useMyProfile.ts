import { useCallback } from 'react';
import type { UserProfile } from '../modules/auth/auth.schema';
import { subscribeMyProfile } from '../modules/auth/auth.service';
import { useCurrentUser } from './useAuth';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/** Perfil (nome e e-mail) de quem está logado, em tempo real (FR-ACS-005). */
export function useMyProfile(): SubscriptionResult<UserProfile> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<UserProfile>>(
      (onData, onError) => subscribeMyProfile(uid, onData, onError),
      [uid],
    ),
  );
}
