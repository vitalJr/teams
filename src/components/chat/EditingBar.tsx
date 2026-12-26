import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { IconButton } from '../ui';

type EditingBarProps = {
  /** Texto da mensagem antes da edição, em 1 linha. */
  originalText: string;
  onCancel: () => void;
};

/** Faixa acima do campo no modo de edição (components.md §18, screens.md §24.2). */
export function EditingBar({ originalText, onCancel }: EditingBarProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      <Ionicons
        name="create-outline"
        size={iconSize.md}
        color={colors.primary}
      />
      <View style={styles.quote}>
        <Text style={styles.title}>Editando mensagem</Text>
        <Text style={styles.original} numberOfLines={1}>
          {originalText}
        </Text>
      </View>
      <IconButton icon="close" label="Cancelar edição" onPress={onCancel} />
    </View>
  );
}

const QUOTE_BORDER_WIDTH = 3;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      backgroundColor: c.surface,
    },
    quote: {
      flex: 1,
      borderLeftWidth: QUOTE_BORDER_WIDTH,
      borderLeftColor: c.primary,
      paddingLeft: spacing.sm,
    },
    title: { ...typography.labelSmall, color: c.primary },
    original: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
