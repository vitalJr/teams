import { useCallback } from 'react';
import { subscribeShareVisits } from '../modules/social/visits.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type SubscriptionResult } from './useSubscription';

/** "Compartilhar minhas visitas" (`visitSettings/me`), ao vivo. */
export function useShareVisits(): SubscriptionResult<boolean> {
  const { uid } = useCurrentUser();
  const subscribe = useCallback(
    (onData: (shareVisits: boolean) => void, onError: (error: Error) => void) =>
      subscribeShareVisits(uid, onData, onError),
    [uid],
  );
  return useSubscription(subscribe);
}
