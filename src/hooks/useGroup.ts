import { useCallback } from 'react';
import type { Group } from '../modules/groups/group.schema';
import { subscribeGroup } from '../modules/groups/group.service';
import { useSubscription, type Subscribe } from './useSubscription';

/** `chats/{groupId}` (nome atual e criação) em tempo real; `null` se ausente. */
export function useGroup(groupId: string) {
  return useSubscription(
    useCallback<Subscribe<Group | null>>(
      (onData, onError) => subscribeGroup(groupId, onData, onError),
      [groupId],
    ),
  );
}
