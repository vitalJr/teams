import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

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

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  buttonOutline: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.6 },
  text: { color: colors.textOnPrimary, fontWeight: 'bold' },
  textOutline: { color: colors.primary },
});
