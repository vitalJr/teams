import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { LIKE_LABEL } from '../../lib/likes';
import { iconSize, sizes, spacing, typography, type ColorTokens } from '../theme';

type LikeButtonProps = {
  isLiked: boolean;
  onPress: () => void;
};

/**
 * "Curtir" (design social SOC-05, §10): polegar vazado; curtido, preenchido e
 * em `primary` (a forma muda, não só a cor). O leitor de tela ouve "Curtir,
 * selecionado".
 */
export function LikeButton({ isLiked, onPress }: LikeButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const color = isLiked ? colors.primary : colors.onSurfaceVariant;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={LIKE_LABEL}
      accessibilityState={{ selected: isLiked }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons
        accessible={false}
        name={isLiked ? 'thumbs-up' : 'thumbs-up-outline'}
        size={iconSize.md}
        color={color}
      />
      <Text style={[styles.label, { color }]}>{LIKE_LABEL}</Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    button: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      minHeight: sizes.touchTarget,
      borderRadius: sizes.touchTarget / 2,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    label: { ...typography.labelSmall },
  });
