import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { radius } from '../theme';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

type SmallButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  isOutline?: boolean;
};

/** Botão compacto, para ações dentro de um item de lista. */
export function SmallButton({
  label,
  onPress,
  disabled = false,
  isOutline = false,
}: SmallButtonProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isOutline && styles.buttonOutline,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      <Text style={[styles.text, isOutline && styles.textOutline]}>
        {label}
      </Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    button: {
      backgroundColor: c.primary,
      borderColor: c.primary,
      borderWidth: 1,
      borderRadius: radius.sm,
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    buttonOutline: { backgroundColor: 'transparent' },
    pressed: { opacity: 0.6 },
    text: { color: c.onPrimary, fontWeight: 'bold' },
    textOutline: { color: c.primary },
  });
