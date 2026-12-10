import React from 'react';
import { images } from '../../components/images';
import { ListItem, SubscriptionList } from '../../components/ui';
import { useConversations } from '../../hooks/useConversations';
import { useOpenChat } from '../../hooks/useOpenChat';

export function ConversationsTab() {
  const conversations = useConversations();
  const openChat = useOpenChat();

  return (
    <SubscriptionList
      state={conversations}
      emptyMessage="Nenhuma conversa iniciada"
      emptyImage={images.emptyConversations}
      renderItem={conversation => (
        <ListItem
          title={conversation.name}
          subtitle={conversation.lastMessage}
          onPress={() => openChat(conversation)}
        />
      )}
    />
  );
}
