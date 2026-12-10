import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { maxFontScale, typography, type ColorTokens } from '../theme';

type TabBarLabelProps = { isFocused: boolean; children: string };

/** Rótulo da tab bar, com ampliação de fonte limitada (espaço fixo). */
export function TabBarLabel({ isFocused, children }: TabBarLabelProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Text
      maxFontSizeMultiplier={maxFontScale.fixed}
      numberOfLines={1}
      style={isFocused ? styles.focused : styles.label}
    >
      {children}
    </Text>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    label: { ...typography.caption, color: c.onSurfaceVariant },
    focused: { ...typography.caption, color: c.primary, fontWeight: '600' },
  });
