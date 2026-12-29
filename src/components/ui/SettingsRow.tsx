import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import { Badge } from './Badge';
import type { IconName } from './icons';

type SettingsRowProps = {
  icon: IconName;
  title: string;
  onPress: () => void;
  /** Ação destrutiva: texto e ícone em `error`, sem chevron. */
  isDestructive?: boolean;
  /** Ação no grupo (ex.: "Adicionar membros", §29.1): texto e ícone em `primary`. */
  isAccent?: boolean;
  /** Mostra o chevron quando a linha abre outra tela. */
  isNavigation?: boolean;
  /** Valor à direita (ex.: número de bloqueados). Vazio: não aparece. */
  value?: string;
  /**
   * Número em pílula antes do chevron (ex.: depoimentos pendentes, S-SOC-9).
   * Não é lido sozinho: inclua o número no `accessibilityLabel`.
   */
  badgeCount?: number;
  /** Divisor abaixo da linha (quando não é a última do grupo). */
  hasDivider?: boolean;
  /** Outra ação em andamento (ex.: perfil por pedido, screens.md §12.11.4). */
  disabled?: boolean;
  /** Rótulo lido quando o título não basta (ex.: "Cancelar pedido para Ana"). */
  accessibilityLabel?: string;
  /** O que o toque faz, quando o título não diz (ex.: "Excluir conta"). */
  accessibilityHint?: string;
};

/** Linha tocável de um `SettingsGroup`. */
export function SettingsRow({
  icon,
  title,
  onPress,
  isDestructive = false,
  isAccent = false,
  isNavigation = false,
  value,
  badgeCount = 0,
  hasDivider = false,
  disabled = false,
  accessibilityLabel = title,
  accessibilityHint,
}: SettingsRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const contentColor = isDestructive
    ? colors.error
    : isAccent
    ? colors.primary
    : colors.onSurfaceVariant;
  const hasValue = value !== undefined && value !== '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        hasValue ? `${accessibilityLabel}, ${value}` : accessibilityLabel
      }
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Ionicons
        name={icon}
        size={iconSize.lg}
        color={contentColor}
        style={disabled ? styles.disabled : undefined}
      />
      <Text
        style={[
          styles.title,
          isDestructive && styles.destructive,
          isAccent && styles.accent,
          disabled && styles.disabled,
        ]}
      >
        {title}
      </Text>
      {hasValue && <Text style={styles.value}>{value}</Text>}
      <Badge count={badgeCount} />
      {isNavigation && !isDestructive && (
        <Ionicons
          name="chevron-forward"
          size={iconSize.md}
          color={colors.outline}
        />
      )}
      {hasDivider && <View style={styles.divider} />}
    </Pressable>
  );
}

const ROW_MIN_HEIGHT = 56;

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
    // O divisor começa depois do ícone (recuo de 56).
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
    destructive: { color: c.error },
    accent: { color: c.primary },
    disabled: { opacity: stateOpacity.disabled },
    value: { ...typography.body, color: c.onSurfaceVariant },
  });
