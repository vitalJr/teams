import React from 'react';
import type {
  ListedConversation,
  ListedGroupConversation,
} from '../../hooks/useConversationLists';
import { useShownMuted } from '../../hooks/useConversationMute';
import { useGroupListTyping } from '../../hooks/useListTyping';
import { groupSpokenName } from '../../lib/group-chat';
import type { ListItemAccessibilityAction } from '../ui';
import { ConversationListItem } from './ConversationListItem';
import { DirectConversationItem } from './DirectConversationItem';

type ListedConversationItemProps = {
  conversation: ListedConversation;
  myUid: string;
  now: number;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityActions: readonly ListItemAccessibilityAction[];
};

const CLEARED_PREVIEW = { text: '', spokenText: '' };

/** Um item de Conversas ou Arquivadas: 1:1 ou grupo (screens.md §25.6). */
export function ListedConversationItem({
  conversation,
  ...itemProps
}: ListedConversationItemProps) {
  const isMuted = useShownMuted(conversation.id, conversation.mutedAt);
  if (conversation.kind === 'direct') {
    return (
      <DirectConversationItem
        conversation={conversation}
        isMuted={isMuted}
        isPinned={conversation.isPinned === true}
        {...itemProps}
      />
    );
  }
  return (
    <GroupConversationItem
      conversation={conversation}
      isMuted={isMuted}
      isPinned={conversation.isPinned === true}
      {...itemProps}
    />
  );
}

/** Um grupo da lista, com "{nome} está digitando…" no lugar da prévia. */
function GroupConversationItem({
  conversation,
  ...itemProps
}: Omit<ListedConversationItemProps, 'conversation'> & {
  conversation: ListedGroupConversation;
  isMuted: boolean;
  isPinned: boolean;
}) {
  const typingText = useGroupListTyping(conversation.id);
  return (
    <ConversationListItem
      name={conversation.name}
      spokenName={groupSpokenName(conversation.name)}
      peerUid={conversation.id}
      lastMessage={{
        type: conversation.lastMessageType,
        text: conversation.lastMessage,
        senderUid: conversation.lastSenderUid,
      }}
      // Fixada apagada sem mensagem nova: sem prévia (Q-PIN-4 = A).
      preview={
        conversation.isCleared === true ? CLEARED_PREVIEW : conversation.preview
      }
      updatedAt={conversation.updatedAt}
      unreadCount={conversation.unreadCount}
      typingText={typingText}
      hasMention={conversation.hasMention === true}
      {...itemProps}
    />
  );
}
