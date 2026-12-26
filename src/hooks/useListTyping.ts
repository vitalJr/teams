import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { typingLabel } from '../lib/typing';
import type { ChatMember } from '../modules/groups/group.schema';
import {
  getGroupDirectorySnapshot,
  requestGroupMembers,
  subscribeGroupDirectory,
} from '../modules/groups/group-directory.service';
import { subscribeMyMembership } from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';
import { useIsOffline } from './useConnection';
import { useMemberLookup } from './useMemberIdentities';
import { useSubscription, type Subscribe } from './useSubscription';
import { useChatTypers } from './useTyping';

/** "digitando…" no lugar da prévia de uma conversa 1:1 (só com contato, screens.md §28). */
export function useDirectListTyping(
  chatId: string,
  isContact: boolean,
): string | undefined {
  const isOffline = useIsOffline();
  const typers = useChatTypers(chatId, isContact && !isOffline);
  return typingLabel(typers, false) ?? undefined;
}

/**
 * "{nome} está digitando…" no lugar da prévia de um grupo, só enquanto sou
 * membro ativo (a regra nega a quem saiu, BR-GRP-011). Os nomes vêm das
 * entradas lidas por id (como as prévias); quem ainda não chegou espera.
 */
export function useGroupListTyping(groupId: string): string | undefined {
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const myEntry = useSubscription(
    useCallback<Subscribe<ChatMember | null>>(
      (onData, onError) =>
        subscribeMyMembership(uid, groupId, onData, onError),
      [uid, groupId],
    ),
  );
  const isActive =
    myEntry.status === 'ready' &&
    myEntry.data !== null &&
    myEntry.data.leftAt === undefined;
  const typers = useChatTypers(groupId, isActive && !isOffline);
  const directory = useSyncExternalStore(
    subscribeGroupDirectory,
    getGroupDirectorySnapshot,
  );
  const nameOf = useMemberLookup(typers);

  useEffect(() => {
    if (typers.length > 0) {
      requestGroupMembers(groupId, typers);
    }
  }, [groupId, typers]);

  const entries = directory.members.get(groupId);
  const names = typers
    .filter(typerUid => entries?.has(typerUid) === true)
    .map(typerUid => nameOf(typerUid, entries?.get(typerUid)?.name).name);
  return typingLabel(names, true) ?? undefined;
}
