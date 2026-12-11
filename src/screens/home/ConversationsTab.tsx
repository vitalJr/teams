import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Avatar, ListItem, SubscriptionList } from '../../components/ui';
import { useConversations } from '../../hooks/useConversations';
import { useOpenChat } from '../../hooks/useOpenChat';
import { messageBodyText } from '../../lib/format';

export function ConversationsTab() {
  const conversations = useConversations();
  const openChat = useOpenChat();
  const navigation = useNavigation();

  return (
    <SubscriptionList
      state={conversations}
      empty={{
        icon: 'chatbubble-outline',
        title: 'Nenhuma conversa ainda',
        description: 'Escolha um contato para começar a conversar.',
        action: {
          title: 'Ver contatos',
          onPress: () => navigation.navigate('Home', { screen: 'Contacts' }),
        },
      }}
      renderItem={conversation => (
        <ListItem
          leading={
            <Avatar name={conversation.name} uid={conversation.peerUid} />
          }
          title={conversation.name}
          subtitle={messageBodyText({
            type: conversation.lastMessageType,
            text: conversation.lastMessage,
          })}
          onPress={() =>
            openChat({ id: conversation.peerUid, name: conversation.name })
          }
        />
      )}
    />
  );
}
