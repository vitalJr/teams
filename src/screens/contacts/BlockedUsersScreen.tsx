import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BlockedUserItem } from '../../components/blocks/BlockedUserItem';
import type { ColorTokens } from '../../components/theme';
import { ConnectionBanner, SubscriptionList } from '../../components/ui';
import { useBlockedUsers } from '../../hooks/useBlockedUsers';
import { useIsOffline } from '../../hooks/useConnection';
import { useThemedStyles } from '../../hooks/useTheme';
import { useUnblockUser } from '../../hooks/useUnblockUser';
import { useWithoutDeletedUsers } from '../../hooks/useWithoutDeletedUsers';
import { blockedUserLines } from '../../modules/contacts/contacts.service';

/**
 * Usuários bloqueados (FR-CON-003, screens.md §21.6): nome, e-mail e data do
 * bloqueio, do mais recente para o mais antigo. Neste passo, é o único lugar
 * para desbloquear.
 */
export function BlockedUsersScreen() {
  const styles = useThemedStyles(createStyles);
  // Limpeza tardia (BR-DEL-007): sem as contas excluídas, apagadas ao abrir;
  // skeleton até a lista e os marcadores chegarem (§16.1).
  const blockedUsers = useWithoutDeletedUsers(useBlockedUsers(), {
    list: 'blocks',
    waitsForMarkers: true,
    removesLeftovers: true,
  });
  const isOffline = useIsOffline();
  const { confirmUnblock, isUnblocking } = useUnblockUser();

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      <SubscriptionList
        state={blockedUsers}
        empty={{ icon: 'ban-outline', title: 'Você não bloqueou ninguém.' }}
        renderItem={blockedUser => {
          const lines = blockedUserLines(blockedUser);
          return (
            <BlockedUserItem
              id={blockedUser.id}
              name={lines.title}
              email={lines.subtitle}
              blockedAt={blockedUser.createdAt}
              isUnblocking={isUnblocking(blockedUser.id)}
              onUnblock={() => confirmUnblock(blockedUser)}
            />
          );
        }}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
