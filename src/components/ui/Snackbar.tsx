import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  elevation,
  iconSize,
  motion,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

export type SnackbarAction = { label: string; onPress: () => void };

type SnackbarProps = {
  message: string;
  action?: SnackbarAction;
  /** Ícone opcional antes do texto (components.md §13); só decorativo. */
  icon?: IconName;
  onDismiss: () => void;
  /** Distância da base da tela (ex.: altura da tab bar). 0 = só a área segura. */
  bottomOffset: number;
};

/** Aviso curto na base da tela, com ação opcional (D11). Tocar fecha. */
export function Snackbar({
  message,
  action,
  icon,
  onDismiss,
  bottomOffset,
}: SnackbarProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isReduceMotion = useReduceMotion();
  const keyboardHeight = useKeyboardHeight();
  const opacity = useRef(new Animated.Value(isReduceMotion ? 1 : 0)).current;

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: motion.duration.fast,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  // No iOS o teclado cobre a janela: o aviso sobe junto para continuar visível.
  // No Android a janela já encolhe com o teclado.
  const keyboardOffset = Platform.OS === 'ios' ? keyboardHeight : 0;
  const bottom =
    Math.max(bottomOffset > 0 ? bottomOffset : insets.bottom, keyboardOffset) +
    spacing.md;

  return (
    <Animated.View style={[styles.container, { bottom, opacity }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Toque para fechar"
        onPress={onDismiss}
        style={styles.messageArea}
      >
        {icon !== undefined && (
          <Ionicons
            name={icon}
            size={iconSize.md}
            color={colors.inverseOnSurface}
          />
        )}
        <Text style={styles.message}>{message}</Text>
      </Pressable>
      {action !== undefined && (
        <Pressable
          accessibilityRole="button"
          hitSlop={spacing.sm}
          onPress={() => {
            onDismiss();
            action.onPress();
          }}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{action.label}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingLeft: spacing.md,
      paddingRight: spacing.xs,
      borderRadius: radius.md,
      backgroundColor: c.inverseSurface,
      ...elevation.level2,
    },
    messageArea: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.ms,
    },
    message: { flex: 1, ...typography.bodySmall, color: c.inverseOnSurface },
    action: {
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: spacing.ms,
      borderRadius: radius.sm,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    actionText: { ...typography.labelSmall, color: c.inversePrimary },
  });
