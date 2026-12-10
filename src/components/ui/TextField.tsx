import React from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { radius, spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';

export function TextField(props: TextInputProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.onSurfaceVariant}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

/** Campo de e-mail já configurado (teclado, autocompletar, sem maiúsculas). */
export function EmailField(props: TextInputProps) {
  return (
    <TextField
      placeholder="E-mail"
      autoCapitalize="none"
      autoComplete="email"
      keyboardType="email-address"
      textContentType="emailAddress"
      {...props}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    input: {
      backgroundColor: c.surface,
      borderColor: c.outlineVariant,
      borderWidth: 1,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: 12,
      fontSize: 16,
      color: c.onSurface,
    },
  });
