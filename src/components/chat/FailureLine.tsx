import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

/** Linha em `error` abaixo de um balão com falha (envio ou download). */
export function FailureLine({ text }: { text: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.failure}>
      <Ionicons
        name="alert-circle-outline"
        size={iconSize.sm - 2}
        color={colors.error}
      />
      <Text style={styles.failureText}>{text}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    failure: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      maxWidth: sizes.bubbleMaxWidth,
      marginTop: spacing.xs,
    },
    failureText: { ...typography.caption, color: c.error, flexShrink: 1 },
  });
