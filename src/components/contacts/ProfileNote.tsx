import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import type { IconName } from '../ui';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

type ProfileNoteProps = { icon: IconName; message: string };

/**
 * Linha de estado sem ações no lugar da ação principal do perfil: "Vocês não
 * são mais contatos." (screens.md §12.5) ou "Este pedido não está mais
 * pendente." (§12.11.2).
 */
export function ProfileNote({ icon, message }: ProfileNoteProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View accessible accessibilityRole="text" style={styles.row}>
      <Ionicons
        name={icon}
        size={iconSize.sm}
        color={colors.onSurfaceVariant}
      />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    message: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
      flexShrink: 1,
    },
  });
