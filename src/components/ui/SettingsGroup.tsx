import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { radius, spacing, typography, type ColorTokens } from '../theme';

type SettingsGroupProps = {
  /** Rótulo do grupo (exibido em maiúsculas). Sem rótulo, só o cartão. */
  label?: string;
  children: ReactNode;
};

/** Cartão que agrupa linhas de configuração (`SettingsRow`). */
export function SettingsGroup({ label, children }: SettingsGroupProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.group}>
      {label !== undefined && (
        <Text accessibilityRole="header" style={styles.label}>
          {label.toUpperCase()}
        </Text>
      )}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    group: { paddingTop: spacing.lg },
    label: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.sm,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      marginHorizontal: spacing.md,
      overflow: 'hidden',
    },
  });
