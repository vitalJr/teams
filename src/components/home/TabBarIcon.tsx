import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, radius, type ColorTokens } from '../theme';
import type { IconName } from '../ui';

type TabBarIconProps = {
  isFocused: boolean;
  icon: IconName;
  iconFocused: IconName;
};

/** Ícone da tab bar: contorno quando inativo; preenchido sobre uma pílula quando ativo. */
export function TabBarIcon({ isFocused, icon, iconFocused }: TabBarIconProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={[styles.pill, isFocused && styles.pillFocused]}>
      <Ionicons
        name={isFocused ? iconFocused : icon}
        size={iconSize.lg}
        color={isFocused ? colors.primary : colors.onSurfaceVariant}
      />
    </View>
  );
}

const PILL_WIDTH = 56;
const PILL_HEIGHT = 30;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    pill: {
      width: PILL_WIDTH,
      height: PILL_HEIGHT,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pillFocused: { backgroundColor: c.primaryContainer },
  });
