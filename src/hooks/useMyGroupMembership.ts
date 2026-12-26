import { useCallback } from 'react';
import { membershipOf, type GroupMembership } from '../lib/group-chat';
import type { ChatMember } from '../modules/groups/group.schema';
import { subscribeMyMembership } from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** A minha participação no grupo em tempo real; `undefined` até a entrada chegar. */
export function useMyGroupMembership(groupId: string) {
  const { uid } = useCurrentUser();
  const entry = useSubscription(
    useCallback<Subscribe<ChatMember | null>>(
      (onData, onError) => subscribeMyMembership(uid, groupId, onData, onError),
      [uid, groupId],
    ),
  );
  const membership: GroupMembership | undefined =
    entry.status === 'ready' ? membershipOf(entry.data) : undefined;
  return {
    membership,
    errorMessage: entry.status === 'error' ? entry.message : undefined,
    retry: entry.retry,
  };
}
