import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import type { ColorTokens } from '../theme';

type LogoProps = { size?: number };

// Geometria do LOGO do protótipo (docs/design/design-refresh/prototype/index.html),
// desenhada numa grade de 64 × 64 e escalada para `size`. Feita com Views para não
// precisar de dependência de SVG.
const GRID = 64;

/** Marca Prosa: balão branco com três pontos num quadrado arredondado roxo (D1). */
export function Logo({ size = 72 }: LogoProps) {
  const styles = useThemedStyles(createStyles);
  const unit = size / GRID;
  const at = (value: number) => value * unit;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Prosa"
      style={[
        styles.square,
        { width: size, height: size, borderRadius: at(18) },
      ]}
    >
      <View
        style={[
          styles.bubble,
          {
            left: at(10),
            top: at(16),
            width: at(44),
            height: at(29),
            borderRadius: at(7),
          },
        ]}
      />
      {/* Ponta do balão: triângulo retângulo feito com bordas. */}
      <View
        style={[
          styles.tail,
          {
            left: at(21),
            top: at(45) - 0.5,
            borderTopWidth: at(8),
            borderRightWidth: at(10),
          },
        ]}
      />
      {[23.5, 32, 40.5].map(centerX => (
        <View
          key={centerX}
          style={[
            styles.dot,
            {
              left: at(centerX - 3.2),
              top: at(30.5 - 3.2),
              width: at(6.4),
              height: at(6.4),
              borderRadius: at(3.2),
            },
          ]}
        />
      ))}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    square: { backgroundColor: c.primary, overflow: 'hidden' },
    bubble: { position: 'absolute', backgroundColor: c.onPrimary },
    tail: {
      position: 'absolute',
      width: 0,
      height: 0,
      borderTopColor: c.onPrimary,
      borderRightColor: 'transparent',
    },
    dot: { position: 'absolute', backgroundColor: c.primary },
  });
