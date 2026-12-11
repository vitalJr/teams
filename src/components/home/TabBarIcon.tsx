import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, radius, spacing, type ColorTokens } from '../theme';
import { Badge, type IconName } from '../ui';

type TabBarIconProps = {
  isFocused: boolean;
  icon: IconName;
  iconFocused: IconName;
  /** Contador no canto do ícone; com 0 (ou sem valor) não aparece. */
  badgeCount?: number;
};

/** Ícone da tab bar: contorno quando inativo; preenchido sobre uma pílula quando ativo. */
export function TabBarIcon({
  isFocused,
  icon,
  iconFocused,
  badgeCount = 0,
}: TabBarIconProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={[styles.pill, isFocused && styles.pillFocused]}>
      <Ionicons
        name={isFocused ? iconFocused : icon}
        size={iconSize.lg}
        color={isFocused ? colors.primary : colors.onSurfaceVariant}
      />
      {badgeCount > 0 && (
        <View style={styles.badge}>
          <Badge count={badgeCount} />
        </View>
      )}
    </View>
  );
}

const PILL_WIDTH = 56;
const PILL_HEIGHT = 30;
const BADGE_BORDER = 2;
// O badge sobrepõe ~8 do canto superior direito do ícone (screens.md §4).
const BADGE_LEFT = (PILL_WIDTH + iconSize.lg) / 2 - spacing.sm - BADGE_BORDER;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    pill: {
      width: PILL_WIDTH,
      height: PILL_HEIGHT,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      // O badge fica parte fora da pílula; não pode ser cortado no Android.
      overflow: 'visible',
    },
    pillFocused: { backgroundColor: c.primaryContainer },
    badge: {
      position: 'absolute',
      top: -spacing.xs - BADGE_BORDER,
      left: BADGE_LEFT,
      borderWidth: BADGE_BORDER,
      borderColor: c.surface,
      borderRadius: radius.pill,
    },
  });
