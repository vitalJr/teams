import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { ColorTokens } from '../theme';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';

export function LoadingView() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.background,
    },
  });
