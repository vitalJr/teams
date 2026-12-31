import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  maxFontScale,
  radius,
  sizes,
  typography,
  type ColorTokens,
} from '../theme';

/**
 * Marca "@" na linha do grupo (BR-MEN-007, design fase 6): círculo `primary`
 * com "@". Decorativa: o estado vai no rótulo da linha (", menção a você").
 */
export function MentionMark() {
  const styles = useThemedStyles(createStyles);
  return (
    <View testID="mention-mark" style={styles.mark}>
      <Text style={styles.text} maxFontSizeMultiplier={maxFontScale.fixed}>
        @
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    mark: {
      minWidth: sizes.badgeMinSize,
      minHeight: sizes.badgeMinSize,
      borderRadius: radius.pill,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { ...typography.caption, fontWeight: '700', color: c.onPrimary },
  });
