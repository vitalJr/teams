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

  const hasText = value !== '';

  // Contêiner de 48 (área de toque) com margem de −4: a pílula de 40 fica no
  // mesmo lugar, e o botão de limpar tem 48 × 48 sem `hitSlop` (no Android o
  // toque fora do pai não chega ao botão).
  return (
    <View style={styles.touchArea}>
      <View style={[styles.field, hasText && styles.fieldWithClear]}>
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
      </View>
      {hasText && (
        <Pressable
          accessibilityLabel="Limpar busca"
          accessibilityRole="button"
          onPress={() => onChangeText('')}
          style={styles.clear}
        >
          {({ pressed }) => (
            <View style={[styles.clearCircle, pressed && styles.pressed]}>
              <Ionicons
                name="close-circle"
                size={iconSize.md}
                color={colors.onSurfaceVariant}
              />
            </View>
          )}
        </Pressable>
      )}
    </View>
  );
}

const FIELD_HEIGHT = 40;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    touchArea: {
      minHeight: sizes.touchTarget,
      justifyContent: 'center',
      marginVertical: -(sizes.touchTarget - FIELD_HEIGHT) / 2,
    },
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
    // Reserva o espaço do botão: o ícone fica a 24 da borda, como antes.
    fieldWithClear: { paddingRight: sizes.touchTarget },
    input: {
      flex: 1,
      height: FIELD_HEIGHT,
      paddingVertical: 0,
      fontSize: typography.body.fontSize,
      color: c.onSurface,
    },
    clear: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    clearCircle: {
      width: FIELD_HEIGHT,
      height: FIELD_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
    },
    pressed: { backgroundColor: c.pressedOverlay },
  });
