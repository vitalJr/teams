import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing } from '../theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
  variant?: 'primary' | 'light';
};

export function Button({
  title,
  onPress,
  isLoading = false,
  variant = 'primary',
}: ButtonProps) {
  const isLight = variant === 'light';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isLoading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isLight && styles.buttonLight,
        (pressed || isLoading) && styles.pressed,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator
          color={isLight ? colors.primary : colors.textOnPrimary}
        />
      ) : (
        <Text style={[styles.text, isLight && styles.textLight]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonLight: { backgroundColor: colors.background },
  pressed: { opacity: 0.7 },
  text: { color: colors.textOnPrimary, fontSize: 16, fontWeight: '700' },
  textLight: { color: colors.primary },
});
