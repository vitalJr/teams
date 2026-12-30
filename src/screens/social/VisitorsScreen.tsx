import { StackActions } from '@react-navigation/native';
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { OPEN_PROFILE_HINT } from '../../components/contacts/ContactActionsSheet';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Avatar,
  ConnectionBanner,
  EmptyState,
  ErrorState,
  ListItem,
  SkeletonList,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useNow } from '../../hooks/useNow';
import { useRecentVisitors } from '../../hooks/useRecentVisitors';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  formatVisitDate,
  NO_VISITS_TEXT,
  VISITORS_ERROR_TITLE,
  VISITORS_FOOTER,
} from '../../lib/visits';
import type { RootScreenProps } from '../../navigation/types';

/**
 * "Visitantes recentes" (FR-SOC-014, design social SOC-08): até 20 visitas
 * dos últimos 30 dias, com data e hora; o toque abre o perfil. Ao abrir,
 * limpa as antigas (W47, dentro do hook).
 */
export function VisitorsScreen({ navigation }: RootScreenProps<'Visitors'>) {
  const styles = useThemedStyles(createStyles);
  const view = useRecentVisitors();
  const now = useNow();
  const isOffline = useIsOffline();

  let body: React.ReactNode;
  if (view.status === 'loading') {
    body = <SkeletonList />;
  } else if (view.status === 'error') {
    body = (
      <ErrorState
        title={VISITORS_ERROR_TITLE}
        message={view.message}
        onRetry={view.retry}
      />
    );
  } else if (view.status === 'hidden' || view.visitors.length === 0) {
    // Desligado com a tela aberta: a lista foi apagada (BR-SOC-010).
    body = <EmptyState icon="eye-outline" title={NO_VISITS_TEXT} />;
  } else {
    body = (
      <FlatList
        style={styles.list}
        data={view.visitors}
        keyExtractor={visitor => visitor.visitorUid}
        renderItem={({ item: visitor }) => (
          <ListItem
            title={visitor.name}
            subtitle={formatVisitDate(visitor.visitedAt, now)}
            leading={
              <Avatar
                name={visitor.name}
                uid={visitor.visitorUid}
                photo={visitor.photo}
                size="md"
              />
            }
            hasChevron
            accessibilityHint={OPEN_PROFILE_HINT}
            onPress={() =>
              navigation.dispatch(
                StackActions.push('ContactProfile', {
                  contactId: visitor.visitorUid,
                  name: visitor.name,
                }),
              )
            }
          />
        )}
        ListFooterComponent={
          <Text style={styles.footer}>{VISITORS_FOOTER}</Text>
        }
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {body}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    list: { flex: 1, backgroundColor: c.surface },
    footer: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      padding: spacing.md,
    },
  });
