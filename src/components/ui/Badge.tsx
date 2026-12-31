import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { badgeLabel } from '../../lib/format';
import {
  maxFontScale,
  radius,
  sizes,
  typography,
  type ColorTokens,
} from '../theme';

type BadgeProps = {
  count: number;
  /** `muted`: cinza, para a conversa silenciada (BR-MUT-004, D6-1). */
  tone?: 'default' | 'muted';
};

/**
 * Contador em pílula ("99+" acima de 99; some no 0). Não é lido sozinho:
 * o número entra no rótulo acessível do elemento pai.
 */
export function Badge({ count, tone = 'default' }: BadgeProps) {
  const styles = useThemedStyles(createStyles);
  const label = badgeLabel(count);

  if (label === null) {
    return null;
  }
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, tone === 'muted' && styles.badgeMuted]}
    >
      <Text
        maxFontSizeMultiplier={maxFontScale.fixed}
        style={[styles.text, tone === 'muted' && styles.textMuted]}
      >
        {label}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    badge: {
      minWidth: sizes.badgeMinSize,
      minHeight: sizes.badgeMinSize,
      paddingHorizontal: 6,
      borderRadius: radius.pill,
      backgroundColor: c.badge,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeMuted: { backgroundColor: c.badgeMuted },
    text: { ...typography.caption, fontWeight: '700', color: c.onBadge },
    textMuted: { color: c.onBadgeMuted },
  });
