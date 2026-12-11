import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { ConversationListItem } from '../../components/chat/ConversationListItem';
import { SubscriptionList } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useConversations } from '../../hooks/useConversations';
import { useNow } from '../../hooks/useNow';
import { useOpenChat } from '../../hooks/useOpenChat';

export function ConversationsTab() {
  const conversations = useConversations();
  const { uid } = useCurrentUser();
  const now = useNow();
  const openChat = useOpenChat();
  const navigation = useNavigation();

  return (
    <SubscriptionList
      state={conversations}
      extraData={now}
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
        <ConversationListItem
          name={conversation.name}
          peerUid={conversation.peerUid}
          lastMessage={{
            type: conversation.lastMessageType,
            text: conversation.lastMessage,
            senderUid: conversation.lastSenderUid,
          }}
          updatedAt={conversation.updatedAt}
          unreadCount={conversation.unreadCount}
          myUid={uid}
          now={now}
          onPress={() =>
            openChat({ id: conversation.peerUid, name: conversation.name })
          }
        />
      )}
    />
  );
}
