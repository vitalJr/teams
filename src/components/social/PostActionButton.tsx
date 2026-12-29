import Ionicons from '@expo/vector-icons/Ionicons';
import React, { type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, sizes, spacing, typography, type ColorTokens } from '../theme';

type PostActionButtonProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  /** Marcado (ex.: curtido): `primary` e `selected` para o leitor de tela. */
  isSelected?: boolean;
};

/**
 * Botão da barra de ações do `PostCard` ("Curtir", "Comentar"; design social
 * SOC-05/06): metade da largura, ícone + rótulo, toque de 48.
 */
export function PostActionButton({
  label,
  icon,
  onPress,
  isSelected,
}: PostActionButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const color = isSelected === true ? colors.primary : colors.onSurfaceVariant;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={isSelected === undefined ? undefined : { selected: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons accessible={false} name={icon} size={iconSize.md} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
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
