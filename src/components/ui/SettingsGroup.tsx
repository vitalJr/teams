import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { Button } from './Button';

type SettingsGroupProps = {
  /** Rótulo do grupo (exibido em maiúsculas). Sem rótulo, só o cartão. */
  label?: string;
  children: ReactNode;
  /** Texto abaixo do cartão (ex.: consequência de uma chave, screens.md §23.2). */
  footer?: string;
  /** Botão de texto abaixo do rodapé (ex.: "Tentar de novo" num erro). */
  footerAction?: { title: string; onPress: () => void };
};

/** Cartão que agrupa linhas de configuração (`SettingsRow`, `SettingsSwitchRow`). */
export function SettingsGroup({
  label,
  children,
  footer,
  footerAction,
}: SettingsGroupProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.group}>
      {label !== undefined && (
        <Text accessibilityRole="header" style={styles.label}>
          {label.toUpperCase()}
        </Text>
      )}
      <View style={styles.card}>{children}</View>
      {footer !== undefined && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>{footer}</Text>
          {footerAction !== undefined && (
            <Button
              title={footerAction.title}
              variant="text"
              size="sm"
              onPress={footerAction.onPress}
            />
          )}
        </View>
      )}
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
    footer: {
      paddingTop: spacing.sm,
      paddingHorizontal: spacing.xl,
      alignItems: 'flex-start',
      gap: spacing.xs,
    },
    footerText: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
