import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ListedConversationItem } from '../../components/chat/ListedConversationItem';
import type { ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  SubscriptionList,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useConversationLists } from '../../hooks/useConversationLists';
import { useConversationMenu } from '../../hooks/useConversationMenu';
import { useNow } from '../../hooks/useNow';
import { useOpenConversation } from '../../hooks/useOpenChat';
import { useThemedStyles } from '../../hooks/useTheme';

/**
 * Conversas arquivadas (screens.md §24.5): mesma lista de Conversas, com
 * "Desarquivar" ao segurar. Mensagem nova não desarquiva: o item só sobe
 * aqui (BR-MSG-004, D-MSG-1); quando a última sai, a tela fica aberta e vazia.
 */
export function ArchivedConversationsScreen() {
  const styles = useThemedStyles(createStyles);
  const { archived } = useConversationLists();
  const { uid } = useCurrentUser();
  const now = useNow();
  const isOffline = useIsOffline();
  const openConversation = useOpenConversation();
  const menu = useConversationMenu('archived');

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      <SubscriptionList
        state={archived}
        extraData={now}
        empty={{
          icon: 'archive-outline',
          title: 'Nenhuma conversa arquivada.',
        }}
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
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
