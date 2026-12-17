import { useCallback } from 'react';
import type { BlockedUser } from '../modules/contacts/contacts.schema';
import { subscribeBlockedUsers } from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/** Usuários que eu bloqueei, do mais recente para o mais antigo, em tempo real. */
export function useBlockedUsers(): SubscriptionResult<BlockedUser[]> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<BlockedUser[]>>(
      (onData, onError) => subscribeBlockedUsers(uid, onData, onError),
      [uid],
    ),
  );
}

/**
 * `true` quando eu já bloqueei `userId`. Enquanto a lista carrega (ou com
 * erro), `false`: um bloqueio repetido é tratado pelo serviço (BR-CON-005).
 */
export function isInBlockedList(
  blockedUsers: SubscriptionResult<BlockedUser[]>,
  userId: string,
): boolean {
  return (
    blockedUsers.status === 'ready' &&
    blockedUsers.data.some(blockedUser => blockedUser.id === userId)
  );
}
