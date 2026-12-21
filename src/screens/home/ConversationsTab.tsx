import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ConversationListItem } from '../../components/chat/ConversationListItem';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  SearchField,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useContacts } from '../../hooks/useContacts';
import { useConversations } from '../../hooks/useConversations';
import { useLoadedMessages } from '../../hooks/useLoadedMessages';
import { useNow } from '../../hooks/useNow';
import { useOpenChat } from '../../hooks/useOpenChat';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useThemedStyles } from '../../hooks/useTheme';
import { conversationSearchFields } from '../../lib/format';
import { isLastMessageHidden } from '../../lib/hidden-messages';
import { withPublicProfiles } from '../../lib/public-profiles';
import { filterBySearch, searchTerm } from '../../lib/search';
import type { DirectConversation } from '../../modules/chat/chat.schema';

const peerUid = (conversation: DirectConversation) => conversation.peerUid;

export function ConversationsTab() {
  const styles = useThemedStyles(createStyles);
  const conversations = useConversations();
  // Só quem tem conversa e é contato atual: a conversa somente leitura fica
  // com o nome do resumo (BR-PRF-005), e assim nenhum listener é negado.
  const contacts = useContacts();
  const publicProfiles = usePublicProfiles(
    conversations.status === 'ready' && contacts.status === 'ready'
      ? conversations.data
          .map(peerUid)
          .filter(peerId =>
            contacts.data.some(contact => contact.id === peerId),
          )
      : [],
  );
  const loadedMessages = useLoadedMessages();
  const { uid } = useCurrentUser();
  const now = useNow();
  const openChat = useOpenChat();
  const navigation = useNavigation();
  // Fica no estado da aba, que continua montada ao trocar de aba.
  const [query, setQuery] = useState('');
  const term = searchTerm(query);

  // Refiltra a cada atualização em tempo real, mantendo a ordem por data. Só a
  // lista principal: arquivadas não entram (BR-SRC-006).
  const filtered = useMemo(
    () =>
      conversations.status === 'ready'
        ? {
            ...conversations,
            data: filterBySearch(
              withPublicProfiles(conversations.data, publicProfiles, peerUid),
              query,
              conversationSearchFields,
              (conversation, needle) =>
                loadedMessages.hasMatch(uid, conversation.id, needle),
            ),
          }
        : conversations,
    [conversations, publicProfiles, query, loadedMessages, uid],
  );

  // A busca só aparece quando há conversas (não em carregando, vazio ou erro).
  const hasConversations =
    conversations.status === 'ready' && conversations.data.length > 0;

  const empty: EmptyStateProps =
    hasConversations && term !== ''
      ? {
          icon: 'search-outline',
          title: `Nenhuma conversa encontrada para "${term}".`,
        }
      : {
          icon: 'chatbubble-outline',
          title: 'Nenhuma conversa ainda',
          description: 'Escolha um contato para começar a conversar.',
          action: {
            title: 'Ver contatos',
            onPress: () => navigation.navigate('Home', { screen: 'Contacts' }),
          },
        };

  return (
    <View style={styles.screen}>
      {hasConversations && (
        <View style={styles.search}>
          <SearchField
            label="Buscar conversas"
            value={query}
            onChangeText={setQuery}
          />
        </View>
      )}
      <SubscriptionList
        state={filtered}
        extraData={now}
        empty={empty}
        renderItem={conversation => (
          <ConversationListItem
            name={conversation.name}
            peerUid={conversation.peerUid}
            photo={conversation.photo}
            lastMessage={{
              type: conversation.lastMessageType,
              text: conversation.lastMessage,
              senderUid: conversation.lastSenderUid,
              isHidden: isLastMessageHidden(conversation),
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
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1 },
    search: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.surface,
    },
  });
