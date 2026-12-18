import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

/** Linha "Vocês não são mais contatos." no lugar de "Enviar mensagem" (screens.md §12.5). */
export function NotContactNote() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View accessible accessibilityRole="text" style={styles.row}>
      <Ionicons
        name="person-remove-outline"
        size={iconSize.sm}
        color={colors.onSurfaceVariant}
      />
      <Text style={styles.message}>{NOT_CONTACTS_MESSAGE}</Text>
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
