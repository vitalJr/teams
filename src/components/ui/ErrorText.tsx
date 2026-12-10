import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

export function ErrorText({ message }: { message: string | null }) {
  const styles = useThemedStyles(createStyles);
  if (message === null) {
    return null;
  }
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    error: {
      color: c.error,
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'center',
    },
  });
