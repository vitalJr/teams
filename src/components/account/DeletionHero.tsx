import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

const CIRCLE_SIZE = 96;

/** Círculo com a lixeira (decorativo) e o título das telas de exclusão (§16.2). */
export function DeletionHero({ title }: { title: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={styles.circle}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Ionicons
          name="trash-outline"
          size={iconSize.hero}
          color={colors.onErrorContainer}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { alignItems: 'center', gap: spacing.md },
    circle: {
      width: CIRCLE_SIZE,
      height: CIRCLE_SIZE,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.errorContainer,
    },
    title: { ...typography.headline, color: c.onSurface, textAlign: 'center' },
  });
