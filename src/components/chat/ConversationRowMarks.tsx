import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { iconSize, spacing } from '../theme';
import { Badge } from '../ui';
import { MentionMark } from './MentionMark';

type ConversationRowMarksProps = {
  unreadCount: number;
  /** Sino cortado antes do contador, que fica cinza (BR-MUT-004, design fase 6 §6). */
  isMuted: boolean;
  /** Alfinete depois do sino (FR-PIN-001, design fase 6 §6). */
  isPinned?: boolean;
  /** Marca "@" logo antes do contador (BR-MEN-007, design fase 6). */
  hasMention?: boolean;
};

/**
 * Marcas da 2ª linha da conversa, à direita, nesta ordem: sino de silenciada,
 * alfinete de fixada, "@" de menção e contador.
 * Decorativas: o estado vai no rótulo da linha.
 */
export function ConversationRowMarks({
  unreadCount,
  isMuted,
  isPinned = false,
  hasMention = false,
}: ConversationRowMarksProps) {
  const { colors } = useTheme();
  if (!isMuted && !isPinned && !hasMention && unreadCount <= 0) {
    return null;
  }
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={styles.marks}
    >
      {isMuted && (
        <Ionicons
          testID="muted-mark"
          name="notifications-off"
          size={iconSize.sm}
          color={colors.onSurfaceVariant}
        />
      )}
      {isPinned && (
        <Ionicons
          testID="pinned-mark"
          name="pin"
          size={iconSize.sm}
          color={colors.onSurfaceVariant}
        />
      )}
      {hasMention && <MentionMark />}
      <Badge count={unreadCount} tone={isMuted ? 'muted' : 'default'} />
    </View>
  );
}

const styles = StyleSheet.create({
  marks: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
