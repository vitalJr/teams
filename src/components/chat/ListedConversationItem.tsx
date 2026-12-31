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
        {...itemProps}
      />
    );
  }
  return (
    <GroupConversationItem
      conversation={conversation}
      isMuted={isMuted}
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
      preview={conversation.preview}
      updatedAt={conversation.updatedAt}
      unreadCount={conversation.unreadCount}
      typingText={typingText}
      {...itemProps}
    />
  );
}
