import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type Insets,
} from 'react-native';
import type { ComponentRef, Ref } from 'react';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

/** Instância nativa do botão (para `findNodeHandle`). */
export type ButtonRef = ComponentRef<typeof View>;

export type ButtonVariant = 'filled' | 'tonal' | 'outline' | 'text';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  icon?: IconName;
  isLoading?: boolean;
  /** Rótulo mostrado (e lido) durante o carregamento, ex.: "Entrando…". */
  loadingTitle?: string;
  isDestructive?: boolean;
  disabled?: boolean;
  /** Ocupa a largura toda. Padrão: `true` no `md`, `false` no `sm`. */
  fullWidth?: boolean;
  /** Rótulo lido quando o texto visível não basta (ex.: "Desbloquear Ana"). */
  accessibilityLabel?: string;
  /** Explica, no leitor de tela, por que o botão está desabilitado (D26). */
  accessibilityHint?: string;
  /** Ex.: mover o foco do leitor de tela para o botão (screens.md §22.3). */
  ref?: Ref<ButtonRef>;
};

// O botão pequeno tem 36 de altura visual; o hitSlop completa os 48 de toque.
const SMALL_HIT_SLOP: Insets = {
  top: (sizes.touchTarget - sizes.buttonHeightSmall) / 2,
  bottom: (sizes.touchTarget - sizes.buttonHeightSmall) / 2,
};

export function Button({
  title,
  onPress,
  variant = 'filled',
  size = 'md',
  icon,
  isLoading = false,
  loadingTitle,
  isDestructive = false,
  disabled = false,
  fullWidth,
  accessibilityLabel,
  accessibilityHint,
  ref,
}: ButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const contentColor = buttonContentColor(colors, variant, isDestructive);
  const visibleTitle = isLoading && loadingTitle ? loadingTitle : title;
  const isSmall = size === 'sm';

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? visibleTitle}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, busy: isLoading }}
      disabled={disabled || isLoading}
      hitSlop={isSmall ? SMALL_HIT_SLOP : undefined}
      onPress={onPress}
      style={[
        styles.button,
        isSmall ? styles.small : styles.medium,
        (fullWidth ?? !isSmall) && styles.fullWidth,
        styles[variant],
        isDestructive && variant === 'filled' && styles.filledDestructive,
        disabled && styles.disabled,
      ]}
    >
      {({ pressed }) => (
        <>
          {pressed && <View style={styles.pressedOverlay} />}
          {isLoading ? (
            <ActivityIndicator size="small" color={contentColor} />
          ) : (
            icon !== undefined && (
              <Ionicons name={icon} size={iconSize.md} color={contentColor} />
            )
          )}
          <Text
            style={[
              isSmall ? styles.labelSmall : styles.label,
              { color: contentColor },
            ]}
          >
            {visibleTitle}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** Cor do texto e do ícone para cada variante (components.md §1). */
function buttonContentColor(
  c: ColorTokens,
  variant: ButtonVariant,
  isDestructive: boolean,
): string {
  if (variant === 'filled') {
    return isDestructive ? c.onError : c.onPrimary;
  }
  if (isDestructive) {
    return c.error;
  }
  return variant === 'tonal' ? c.onPrimaryContainer : c.primary;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      borderRadius: radius.pill,
      overflow: 'hidden',
    },
    medium: {
      minHeight: sizes.buttonHeight,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.xs,
    },
    small: {
      minHeight: sizes.buttonHeightSmall,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xxs,
    },
    fullWidth: { alignSelf: 'stretch' },
    filled: { backgroundColor: c.primary },
    filledDestructive: { backgroundColor: c.error },
    tonal: { backgroundColor: c.primaryContainer },
    outline: { borderWidth: 1, borderColor: c.outline },
    text: {},
    disabled: { opacity: stateOpacity.disabled },
    pressedOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: c.pressedOverlay,
    },
    // Números de largura fixa: contagens como "Reenviar em 9 s" não pulam.
    label: {
      ...typography.label,
      textAlign: 'center',
      flexShrink: 1,
      fontVariant: ['tabular-nums'],
    },
    labelSmall: {
      ...typography.labelSmall,
      textAlign: 'center',
      flexShrink: 1,
      fontVariant: ['tabular-nums'],
    },
  });
