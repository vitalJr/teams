import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  type ImageSourcePropType,
} from 'react-native';

type IconButtonProps = {
  /** Texto lido pelo leitor de tela (em português). */
  label: string;
  source: ImageSourcePropType;
  onPress: () => void;
  disabled?: boolean;
  size?: 'md' | 'lg';
};

/** Botão só com ícone. */
export function IconButton({
  label,
  source,
  onPress,
  disabled = false,
  size = 'md',
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [(pressed || disabled) && styles.pressed]}
    >
      <Image source={source} style={styles[size]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  md: { width: 30, height: 30 },
  lg: { width: 44, height: 44 },
  pressed: { opacity: 0.6 },
});
