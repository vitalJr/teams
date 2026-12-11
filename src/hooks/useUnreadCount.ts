import { useCallback } from 'react';
import { subscribeUnreadCount } from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Meu contador de não lidas da conversa com `partnerUid`. */
export function useUnreadCount(partnerUid: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<number>>(
      (onData, onError) =>
        subscribeUnreadCount(uid, partnerUid, onData, onError),
      [uid, partnerUid],
    ),
  );
}
