import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { Logo } from '../brand/Logo';
import { spacing, typography, type ColorTokens } from '../theme';

/** Logo, nome "Prosa" e frase de apresentação, no topo do Login. */
export function AuthBrand() {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.brand}>
      <Logo size={72} />
      <Text accessibilityRole="header" style={styles.wordmark}>
        Prosa
      </Text>
      <Text style={styles.tagline}>
        Converse com seus contatos em tempo real.
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    brand: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
    wordmark: {
      ...typography.display,
      fontWeight: '800',
      color: c.onSurface,
    },
    tagline: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
