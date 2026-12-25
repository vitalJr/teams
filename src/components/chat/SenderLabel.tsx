import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { sizes, spacing, typography, type ColorTokens } from '../theme';

/** Recuo do nome: o avatar (28) + o espaço até o balão (12). */
export const SENDER_INDENT = sizes.avatar.xs + spacing.ms;

/**
 * Nome do autor acima do primeiro balão de cada sequência no grupo
 * (components.md §19). Escondido do leitor: o nome já está no balão.
 */
export function SenderLabel({ name }: { name: string }) {
  const styles = useThemedStyles(createStyles);

  return (
    <Text
      numberOfLines={1}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.label}
    >
      {name}
    </Text>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    label: {
      ...typography.caption,
      fontWeight: '600',
      color: c.onSurfaceVariant,
      marginLeft: SENDER_INDENT,
      marginBottom: spacing.xxs,
    },
  });
