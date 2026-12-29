import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  elevation,
  iconSize,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

const PILL_HEIGHT = 40;

/**
 * Pílula "{n} novos …" no topo da lista (`NewPostsPill`, design social §4 e
 * §6): mesmo visual do `NewMessagesButton`, com a seta para cima.
 */
export function NewItemsPill({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.touchArea}
    >
      {({ pressed }) => (
        <View style={styles.pill}>
          {pressed && <View style={styles.pressedOverlay} />}
          <Ionicons name="arrow-up" size={iconSize.md} color={colors.onPrimary} />
          <Text style={styles.text}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    touchArea: {
      minHeight: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pill: {
      minHeight: PILL_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: c.primary,
      ...elevation.level2,
    },
    pressedOverlay: {
      ...StyleSheet.absoluteFill,
      borderRadius: radius.pill,
      backgroundColor: c.pressedOverlay,
    },
    text: { ...typography.labelSmall, color: c.onPrimary },
  });
