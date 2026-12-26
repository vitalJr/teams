import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  sizes,
  stateOpacity,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

export type IconButtonVariant = 'standard' | 'tonal' | 'filled';

type IconButtonProps = {
  icon: IconName;
  /** Texto lido pelo leitor de tela (em português). Obrigatório: o botão não tem texto. */
  label: string;
  onPress: () => void;
  variant?: IconButtonVariant;
  /** `sm`: círculo de 36 (ex.: câmera sobre o avatar); o toque continua 48. */
  size?: 'md' | 'sm';
  disabled?: boolean;
  /** Cor do ícone `standard` sobre fundos fora do tema (ex.: foto em tela cheia). */
  color?: string;
  /** Dica do leitor de tela (ex.: "Abre as opções de nova conversa."). */
  accessibilityHint?: string;
};

/** Botão só com ícone. A área de toque é sempre de 48 × 48. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'standard',
  size = 'md',
  disabled = false,
  color,
  accessibilityHint,
}: IconButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isFilledDisabled = variant === 'filled' && disabled;

  let iconColor = color ?? colors.onSurface;
  if (variant === 'tonal') {
    iconColor = colors.onPrimaryContainer;
  } else if (variant === 'filled') {
    iconColor = isFilledDisabled ? colors.onSurfaceVariant : colors.onPrimary;
  }

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.touchArea, disabled && styles.disabled]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.circle,
            styles[variant],
            size === 'sm' && styles.small,
            isFilledDisabled && styles.filledDisabled,
          ]}
        >
          {pressed && <View style={styles.pressedOverlay} />}
          <Ionicons
            name={icon}
            size={variant === 'standard' ? iconSize.lg : iconSize.md}
            color={iconColor}
          />
        </View>
      )}
    </Pressable>
  );
}

const TONAL_SIZE = 40;
const SMALL_SIZE = 36;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    touchArea: {
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circle: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      overflow: 'hidden',
    },
    standard: { width: sizes.touchTarget, height: sizes.touchTarget },
    tonal: {
      width: TONAL_SIZE,
      height: TONAL_SIZE,
      backgroundColor: c.primaryContainer,
    },
    filled: {
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      backgroundColor: c.primary,
    },
    filledDisabled: { backgroundColor: c.surfaceVariant },
    small: { width: SMALL_SIZE, height: SMALL_SIZE },
    disabled: { opacity: stateOpacity.disabled },
    pressedOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: c.pressedOverlay,
    },
  });
