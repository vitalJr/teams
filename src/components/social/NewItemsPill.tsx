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
 * Pílula "{n} novos …" (`NewPostsPill`, design social §4 e §6): mesmo visual
 * do `NewMessagesButton`; seta para cima no topo da lista, para baixo acima
 * do composer (comentários).
 */
export function NewItemsPill({
  label,
  onPress,
  direction = 'up',
}: {
  label: string;
  onPress: () => void;
  direction?: 'up' | 'down';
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
          <Ionicons name={direction === 'up' ? 'arrow-up' : 'arrow-down'} size={iconSize.md} color={colors.onPrimary} />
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
