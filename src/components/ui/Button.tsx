import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { radius, spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';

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
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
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
          color={isLight ? colors.primary : colors.onPrimary}
        />
      ) : (
        <Text style={[styles.text, isLight && styles.textLight]}>{title}</Text>
      )}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    button: {
      backgroundColor: c.primary,
      borderRadius: radius.md,
      paddingVertical: 14,
      paddingHorizontal: spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
    },
    buttonLight: { backgroundColor: c.background },
    pressed: { opacity: 0.7 },
    text: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
    textLight: { color: c.primary },
  });
