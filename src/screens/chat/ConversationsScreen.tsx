import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CONVERSATIONS_TITLE } from '../../components/home/ConversationsButton';
import { ArchivedRow } from '../../components/chat/ArchivedRow';
import { ListedConversationItem } from '../../components/chat/ListedConversationItem';
import { spacing, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  IconButton,
  SearchField,
  SubscriptionList,
  type EmptyStateProps,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useConversationLists } from '../../hooks/useConversationLists';
import { useConversationMenu } from '../../hooks/useConversationMenu';
import { useLoadedMessages } from '../../hooks/useLoadedMessages';
import {
  NEW_CONVERSATION_HINT,
  NEW_CONVERSATION_LABEL,
  useNewConversationMenu,
} from '../../hooks/useNewConversationMenu';
import { useNow } from '../../hooks/useNow';
import { useOpenConversation } from '../../hooks/useOpenChat';
import { useThemedStyles } from '../../hooks/useTheme';
import { listedConversationSearchFields } from '../../lib/conversation-list';
import { archivedRowSummary } from '../../lib/archive';
import { pinnedFirst } from '../../lib/pin';
import { filterBySearch, searchTerm } from '../../lib/search';
import type { RootScreenProps } from '../../navigation/types';

/**
 * Cabeçalho da pilha (design social SOC-11): título centralizado e, no iOS,
 * "Voltar" só com a seta.
 */
export const conversationsScreenOptions: NativeStackNavigationOptions = {
  title: CONVERSATIONS_TITLE,
  headerTitleAlign: 'center',
  headerBackButtonDisplayMode: 'minimal',
  headerShadowVisible: false,
};

/**
 * Lista de conversas, empilhada por cima das abas (FR-SOC-018, design social
 * SOC-11): aberta pelo ícone de Novidades; "Voltar" leva de volta a ela.
 */
export function ConversationsScreen({
  navigation,
}: RootScreenProps<'Conversations'>) {
  const styles = useThemedStyles(createStyles);
  const isOffline = useIsOffline();
  const { main, archived, pinnedIds } = useConversationLists();
  const loadedMessages = useLoadedMessages();
  const { uid } = useCurrentUser();
  const now = useNow();
  const openConversation = useOpenConversation();
  const menu = useConversationMenu('main', pinnedIds.length);
  const newConversation = useNewConversationMenu();
  const openNewConversation = newConversation.open;
  const [query, setQuery] = useState('');
  const term = searchTerm(query);

  // "Nova conversa" sai do cabeçalho da antiga aba para o da pilha (D48).
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: newConversationButtonFor(openNewConversation),
    });
  }, [navigation, openNewConversation]);

  // Refiltra a cada atualização em tempo real, mantendo a ordem por data. Só a
  // lista principal: as arquivadas saem antes da busca (BR-SRC-006). Sem
  // busca, as fixadas ficam no topo; com busca, a ordem de hoje (BR-PIN-005).
  const filtered = useMemo(
    () =>
      main.status === 'ready'
        ? {
            ...main,
            data:
              searchTerm(query) === ''
                ? pinnedFirst(main.data, pinnedIds)
                : filterBySearch(
                    main.data,
                    query,
                    listedConversationSearchFields,
                    (conversation, needle) =>
                      loadedMessages.hasMatch(uid, conversation.id, needle),
                  ),
          }
        : main,
    [main, pinnedIds, query, loadedMessages, uid],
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
      <ConnectionBanner isVisible={isOffline} />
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
          <ListedConversationItem
            conversation={conversation}
            myUid={uid}
            now={now}
            onPress={() => openConversation(conversation)}
            onLongPress={() => menu.open(conversation)}
            accessibilityActions={menu.actionsFor(conversation)}
          />
        )}
      />
      <ActionSheet {...menu.sheet} />
      <ActionSheet {...newConversation.sheet} />
    </View>
  );
}

function newConversationButtonFor(onPress: () => void) {
  return () => (
    <IconButton
      icon="create-outline"
      label={NEW_CONVERSATION_LABEL}
      accessibilityHint={NEW_CONVERSATION_HINT}
      variant="tonal"
      onPress={onPress}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    search: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: c.surface,
    },
  });
