import { useCallback } from 'react';
import { membershipOf, type GroupMembership } from '../lib/group-chat';
import type { LoadedMessage } from '../lib/loaded-messages';
import type { Message } from '../modules/chat/chat.schema';
import { rememberShownChatMessages } from '../modules/chat/chat.service';
import {
  GROUP_PAGE_SIZE,
  LEFT_WINDOW_SIZE,
  loadOlderGroupMessages,
} from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';
import { useGroupLive, windowOf } from './useGroupLive';
import { useMessageTimeline } from './useMessageTimeline';
import { usePendingChatMessages } from './useOutbox';

const NO_MESSAGES: Message[] = [];
const NO_HIDDEN_IDS: ReadonlySet<string> = new Set();

/**
 * Mensagens do chat do grupo (`useMessageTimeline`), só dentro da minha
 * janela: a partir de max(`joinedAt`, `clearedAt` + 1) e, se saí, até o
 * `leftAt`, numa janela só de 100, sem "carregar mais antigas" (Q-DM-5 = a).
 * `membership`: `undefined` enquanto a minha entrada não chegou.
 */
export function useGroupChatMessages(groupId: string) {
  const { uid } = useCurrentUser();
  const live = useGroupLive(groupId);
  const pending = usePendingChatMessages(groupId);
  const isLiveReady = live.status === 'ready';
  const entry = isLiveReady ? live.data.entry : null;
  const window =
    entry === null
      ? undefined
      : windowOf(entry, isLiveReady ? live.data.clearedAt : undefined);
  const membership: GroupMembership | undefined = isLiveReady
    ? membershipOf(entry)
    : undefined;
  const isLeft = membership?.status === 'left';
  const start = window?.start;

  const loadOlderPage = useCallback(
    (cursor: Pick<Message, 'id' | 'createdAt'>) =>
      loadOlderGroupMessages(groupId, start ?? 0, cursor),
    [groupId, start],
  );
  const remember = useCallback(
    (shown: readonly LoadedMessage[], hiddenIds: ReadonlySet<string>) =>
      rememberShownChatMessages(uid, groupId, shown, hiddenIds),
    [uid, groupId],
  );

  const liveMessages = isLiveReady ? live.data.messages : NO_MESSAGES;
  const timeline = useMessageTimeline({
    chatId: groupId,
    isLiveReady,
    liveMessages,
    hiddenIds: isLiveReady ? live.data.hiddenIds : NO_HIDDEN_IDS,
    startsAfter: start === undefined ? undefined : start - 1,
    pending,
    pageSize: GROUP_PAGE_SIZE,
    canLoadOlder: !isLeft,
    loadOlderPage,
    remember,
  });

  return {
    live,
    membership,
    window,
    /** Quem saiu e recebeu a janela cheia: há mensagens anteriores que não vê. */
    isLeftWindowFull: isLeft && liveMessages.length >= LEFT_WINDOW_SIZE,
    ...timeline,
  };
}
