import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export function ErrorText({ message }: { message: string | null }) {
  if (message === null) {
    return null;
  }
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.error,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
});
