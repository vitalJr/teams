import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArchivedRow } from '../../components/chat/ArchivedRow';
import { DirectConversationItem } from '../../components/chat/DirectConversationItem';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  SearchField,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useConversationLists } from '../../hooks/useConversationLists';
import { useConversationMenu } from '../../hooks/useConversationMenu';
import { useLoadedMessages } from '../../hooks/useLoadedMessages';
import { useNow } from '../../hooks/useNow';
import { useOpenChat } from '../../hooks/useOpenChat';
import { useThemedStyles } from '../../hooks/useTheme';
import { conversationSearchFields } from '../../lib/format';
import { archivedRowSummary } from '../../lib/archive';
import { filterBySearch, searchTerm } from '../../lib/search';
export function ConversationsTab() {
  const styles = useThemedStyles(createStyles);
  const { main, archived } = useConversationLists();
  const loadedMessages = useLoadedMessages();
  const { uid } = useCurrentUser();
  const now = useNow();
  const openChat = useOpenChat();
  const navigation = useNavigation();
  const menu = useConversationMenu('main');
  // Fica no estado da aba, que continua montada ao trocar de aba.
  const [query, setQuery] = useState('');
  const term = searchTerm(query);

  // Refiltra a cada atualização em tempo real, mantendo a ordem por data. Só a
  // lista principal: as arquivadas saem antes da busca (BR-SRC-006).
  const filtered = useMemo(
    () =>
      main.status === 'ready'
        ? {
            ...main,
            data: filterBySearch(
              main.data,
              query,
              conversationSearchFields,
              (conversation, needle) =>
                loadedMessages.hasMatch(uid, conversation.id, needle),
            ),
          }
        : main,
    [main, query, loadedMessages, uid],
  );

  // Linha "Arquivadas" só com ao menos 1 arquivada e sem texto na busca (D43).
  const archivedSummary =
    archived.status === 'ready' && term === ''
      ? archivedRowSummary(archived.data)
      : null;

  // A busca só aparece quando há conversas (não em carregando, vazio ou erro).
  const hasConversations = main.status === 'ready' && main.data.length > 0;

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
        ListHeaderComponent={
          archivedSummary === null ? undefined : (
            <ArchivedRow
              unreadConversations={archivedSummary.unreadConversations}
              onPress={() => navigation.navigate('ArchivedConversations')}
            />
          )
        }
        renderItem={conversation => (
          <DirectConversationItem
            conversation={conversation}
            myUid={uid}
            now={now}
            onPress={() =>
              openChat({ id: conversation.peerUid, name: conversation.name })
            }
            onLongPress={() => menu.open(conversation)}
            accessibilityActions={menu.actionsFor(conversation)}
          />
        )}
      />
      <ActionSheet {...menu.sheet} />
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
