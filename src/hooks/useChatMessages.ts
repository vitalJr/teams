import { useCallback } from 'react';
import { chatIdFor } from '../lib/keys';
import type { LoadedMessage } from '../lib/loaded-messages';
import type { Message } from '../modules/chat/chat.schema';
import {
  loadOlderMessages,
  MESSAGES_PAGE_SIZE,
  rememberShownMessages,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useMessages } from './useMessages';
import { useMessageTimeline } from './useMessageTimeline';
import { usePendingMessages } from './useOutbox';

const NO_MESSAGES: Message[] = [];
const NO_HIDDEN_IDS: ReadonlySet<string> = new Set();

/**
 * Mensagens do chat 1:1 com `partnerUid` (`useMessageTimeline`), começando
 * depois de `clearedAt` quando apaguei a conversa (BR-MSG-005).
 */
export function useChatMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  const live = useMessages(partnerUid);
  const pending = usePendingMessages(partnerUid);
  const isLiveReady = live.status === 'ready';

  const loadOlderPage = useCallback(
    (
      cursor: Pick<Message, 'id' | 'createdAt'>,
      clearedAt: number | undefined,
    ) => loadOlderMessages(uid, partnerUid, cursor, clearedAt),
    [uid, partnerUid],
  );
  const remember = useCallback(
    (shown: readonly LoadedMessage[], hiddenIds: ReadonlySet<string>) =>
      rememberShownMessages(uid, partnerUid, shown, hiddenIds),
    [uid, partnerUid],
  );

  const timeline = useMessageTimeline({
    chatId: chatIdFor(uid, partnerUid),
    isLiveReady,
    liveMessages: isLiveReady ? live.data.messages : NO_MESSAGES,
    hiddenIds: isLiveReady ? live.data.hiddenIds : NO_HIDDEN_IDS,
    startsAfter: isLiveReady ? live.data.clearedAt : undefined,
    pending,
    pageSize: MESSAGES_PAGE_SIZE,
    canLoadOlder: true,
    loadOlderPage,
    remember,
  });

  return { live, ...timeline };
}
