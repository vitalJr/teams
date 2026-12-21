import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

type SettingsSwitchRowProps = {
  icon: IconName;
  title: string;
  /** Rótulo lido quando o título visível é mais curto. */
  accessibilityLabel: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** Divisor abaixo da linha (quando não é a última do grupo). */
  hasDivider?: boolean;
};

const ROW_MIN_HEIGHT = 56;

/** Linha de um `SettingsGroup` com `Switch` nativo; a linha inteira alterna (components.md §18). */
export function SettingsSwitchRow({
  icon,
  title,
  accessibilityLabel,
  value,
  onValueChange,
  disabled = false,
  hasDivider = false,
}: SettingsSwitchRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const toggle = () => onValueChange(!value);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={toggle}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Ionicons
        name={icon}
        size={iconSize.lg}
        color={colors.onSurfaceVariant}
        style={disabled ? styles.disabled : undefined}
      />
      <Text
        numberOfLines={2}
        style={[styles.title, disabled && styles.disabled]}
      >
        {title}
      </Text>
      {/* A linha é o controle para o leitor de tela; o Switch não é um segundo elemento. */}
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.outline, true: colors.primary }}
        thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
        ios_backgroundColor={colors.outline}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      {hasDivider && <View style={styles.divider} />}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: ROW_MIN_HEIGHT,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    // O divisor começa depois do ícone, como no `SettingsRow`.
    divider: {
      position: 'absolute',
      left: ROW_MIN_HEIGHT,
      right: 0,
      bottom: 0,
      height: 1,
      backgroundColor: c.outlineVariant,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    title: { ...typography.body, color: c.onSurface, flex: 1 },
    disabled: { opacity: stateOpacity.disabled },
  });
