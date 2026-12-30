import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNow } from '../../hooks/useNow';
import { useRecentVisitors } from '../../hooks/useRecentVisitors';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  formatVisitDate,
  NO_VISITS_TEXT,
  SEE_ALL_VISITORS_LABEL,
  VISITORS_CARD_COUNT,
  VISITORS_TITLE,
} from '../../lib/visits';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar, Button, InlineMessage } from '../ui';
import { RETRY_LABEL, SectionCard } from './SectionCard';

/**
 * Cartão "Visitantes recentes" do meu perfil (design social SOC-08): só com
 * o compartilhamento ligado; as 3 visitas mais recentes e "Ver todos".
 */
export function VisitorsCard() {
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const view = useRecentVisitors();
  const now = useNow();

  if (view.status === 'hidden' || view.status === 'loading') {
    return null;
  }
  let body: React.ReactNode;
  if (view.status === 'error') {
    body = (
      <InlineMessage
        tone="error"
        message={view.message}
        action={{ label: RETRY_LABEL, onPress: view.retry }}
      />
    );
  } else if (view.visitors.length === 0) {
    body = <Text style={styles.empty}>{NO_VISITS_TEXT}</Text>;
  } else {
    body = (
      <>
        {view.visitors.slice(0, VISITORS_CARD_COUNT).map(visitor => {
          const date = formatVisitDate(visitor.visitedAt, now);
          return (
            <View
              key={visitor.visitorUid}
              style={styles.row}
              accessible
              accessibilityLabel={`${visitor.name}, ${date}`}
            >
              <Avatar
                name={visitor.name}
                uid={visitor.visitorUid}
                photo={visitor.photo}
                size="sm"
              />
              <Text style={styles.name} numberOfLines={1}>
                {visitor.name}
              </Text>
              <Text style={styles.date}>{date}</Text>
            </View>
          );
        })}
        <View style={styles.actions}>
          <Button
            title={SEE_ALL_VISITORS_LABEL}
            variant="text"
            size="sm"
            onPress={() => navigation.navigate('Visitors')}
          />
        </View>
      </>
    );
  }

  return (
    <SectionCard icon="eye-outline" title={VISITORS_TITLE}>
      {body}
    </SectionCard>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    empty: { ...typography.bodySmall, color: c.onSurfaceVariant },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    name: { ...typography.labelSmall, color: c.onSurface, flex: 1 },
    date: { ...typography.caption, color: c.onSurfaceVariant },
    // "Ver todos" à direita, como em Recados e Depoimentos (R-SOC-9).
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.sm,
    },
  });
