import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  maxFontScale,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  /** Rótulo lido pelo leitor de tela (ex.: "Buscar contatos"). */
  label: string;
  placeholder?: string;
};

/** Campo de busca em pílula, com botão para limpar (components.md §8). */
export function SearchField({
  value,
  onChangeText,
  label,
  placeholder = 'Buscar',
}: SearchFieldProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Ionicons
        name="search-outline"
        size={iconSize.md}
        color={colors.onSurfaceVariant}
      />
      <TextInput
        accessibilityLabel={label}
        accessibilityRole="search"
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        selectionColor={colors.primary}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        // Altura fixa de 40 (components.md §8): o texto cresce até 150%.
        maxFontSizeMultiplier={maxFontScale.fixed}
        style={styles.input}
      />
      {value !== '' && (
        <Pressable
          accessibilityLabel="Limpar busca"
          accessibilityRole="button"
          hitSlop={CLEAR_HIT_SLOP}
          onPress={() => onChangeText('')}
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
        >
          <Ionicons
            name="close-circle"
            size={iconSize.md}
            color={colors.onSurfaceVariant}
          />
        </Pressable>
      )}
    </View>
  );
}

const FIELD_HEIGHT = 40;
// O botão tem a altura do campo; o hitSlop completa a área de toque de 48.
const CLEAR_HIT_SLOP = (sizes.touchTarget - FIELD_HEIGHT) / 2;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      height: FIELD_HEIGHT,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
      paddingLeft: spacing.ms,
      paddingRight: spacing.xs,
    },
    input: {
      flex: 1,
      height: FIELD_HEIGHT,
      paddingVertical: 0,
      fontSize: typography.body.fontSize,
      color: c.onSurface,
    },
    clear: {
      width: FIELD_HEIGHT,
      height: FIELD_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
    },
    pressed: { backgroundColor: c.pressedOverlay },
  });
