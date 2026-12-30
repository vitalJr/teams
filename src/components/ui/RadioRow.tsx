import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';

type RadioRowProps = {
  label: string;
  isSelected: boolean;
  onSelect: () => void;
  disabled?: boolean;
};

/**
 * Uma opção de escolha única (`RadioRow`, design social §6): a linha inteira
 * escolhe. Use dentro de um contêiner com `accessibilityRole="radiogroup"`.
 */
export function RadioRow({
  label,
  isSelected,
  onSelect,
  disabled = false,
}: RadioRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected, disabled }}
      disabled={disabled}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons
        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
        size={iconSize.lg}
        color={isSelected ? colors.primary : colors.onSurfaceVariant}
      />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: sizes.touchTarget,
      paddingVertical: spacing.ms,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    label: { ...typography.body, color: c.onSurface, flex: 1 },
    disabled: { opacity: stateOpacity.disabled },
  });
