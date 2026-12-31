import React from 'react';
import { useDirectListTyping } from '../../hooks/useListTyping';
import { isLastMessageHidden } from '../../lib/hidden-messages';
import type { DirectConversation } from '../../modules/chat/chat.schema';
import type { ListItemAccessibilityAction } from '../ui';
import { ConversationListItem } from './ConversationListItem';

type DirectConversationItemProps = {
  conversation: DirectConversation & {
    photo?: string;
    isContact: boolean;
    isDeleted?: boolean;
  };
  myUid: string;
  now: number;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityActions: readonly ListItemAccessibilityAction[];
  /** Silenciada, como mostrada (FR-MUT-001). */
  isMuted: boolean;
};

/** Uma conversa 1:1 do resumo, igual em Conversas e em Arquivadas (com "digitando…"). */
export function DirectConversationItem({
  conversation,
  myUid,
  now,
  onPress,
  onLongPress,
  accessibilityActions,
  isMuted,
}: DirectConversationItemProps) {
  const typingText = useDirectListTyping(
    conversation.id,
    conversation.isContact,
  );
  return (
    <ConversationListItem
      name={conversation.name}
      peerUid={conversation.peerUid}
      photo={conversation.photo}
      isDeleted={conversation.isDeleted}
      lastMessage={{
        type: conversation.lastMessageType,
        text: conversation.lastMessage,
        senderUid: conversation.lastSenderUid,
        isHidden: isLastMessageHidden(conversation),
      }}
      updatedAt={conversation.updatedAt}
      unreadCount={conversation.unreadCount}
      myUid={myUid}
      now={now}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityActions={accessibilityActions}
      typingText={typingText}
      isMuted={isMuted}
    />
  );
}
