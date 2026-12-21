import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { archivedRowAccessibilityLabel } from '../../lib/archive';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Badge } from '../ui';

type ArchivedRowProps = {
  /** Conversas arquivadas com não lidas (não mensagens, BR-MSG-010); 0 = sem contador. */
  unreadConversations: number;
  onPress: () => void;
};

const ROW_MIN_HEIGHT = 56;
const CIRCLE_SIZE = 40;

/**
 * Primeira linha de Conversas, só com ao menos 1 arquivada (components.md §18,
 * ArchivedRow; D43): "Arquivadas" + contador, em negrito quando há contador.
 */
export function ArchivedRow({
  unreadConversations,
  onPress,
}: ArchivedRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isUnread = unreadConversations > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={archivedRowAccessibilityLabel(unreadConversations)}
      accessibilityHint="Abre as conversas arquivadas."
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.circle}>
        <Ionicons
          name="archive-outline"
          size={iconSize.md}
          color={colors.onSurfaceVariant}
        />
      </View>
      <Text style={[styles.title, isUnread && styles.titleUnread]}>
        Arquivadas
      </Text>
      <View style={styles.trailing}>
        <Badge count={unreadConversations} />
        <Ionicons
          name="chevron-forward"
          size={iconSize.md}
          color={colors.outline}
        />
      </View>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      minHeight: ROW_MIN_HEIGHT,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.outlineVariant,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    circle: {
      width: CIRCLE_SIZE,
      height: CIRCLE_SIZE,
      borderRadius: CIRCLE_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceVariant,
    },
    title: { ...typography.body, color: c.onSurface, flex: 1 },
    titleUnread: { fontWeight: '700' },
    trailing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  });
