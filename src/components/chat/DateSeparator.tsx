import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { radius, spacing, typography, type ColorTokens } from '../theme';

/** Pílula "Hoje" / "Ontem" / "dd/MM/aaaa" entre os dias do chat. */
export function DateSeparator({ label }: { label: string }) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.pill}>
        {label}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { alignItems: 'center', marginTop: spacing.ms },
    pill: {
      ...typography.caption,
      fontWeight: '600',
      color: c.onSurfaceVariant,
      backgroundColor: c.surfaceVariant,
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.ms,
      borderRadius: radius.pill,
      overflow: 'hidden',
    },
  });
