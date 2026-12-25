import React from 'react';
import type { ListedConversation } from '../../hooks/useConversationLists';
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
  if (conversation.kind === 'direct') {
    return (
      <DirectConversationItem conversation={conversation} {...itemProps} />
    );
  }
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
      {...itemProps}
    />
  );
}
