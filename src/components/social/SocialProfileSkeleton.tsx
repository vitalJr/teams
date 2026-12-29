import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useDelayedVisibility } from '../../hooks/useDelayedVisibility';
import { useThemedStyles } from '../../hooks/useTheme';
import { social } from '../socialTokens';
import {
  motion,
  radius,
  sizes,
  spacing,
  type ColorTokens,
} from '../theme';

const CARDS = [0, 1];

/** Carregando o perfil social: retrato + 2 cartões, depois de 150 ms (design social §4). */
export function SocialProfileSkeleton() {
  const styles = useThemedStyles(createStyles);
  const isVisible = useDelayedVisibility(motion.skeletonDelayMs);

  return (
    <View
      accessible
      accessibilityLabel="Carregando"
      accessibilityState={{ busy: true }}
      style={styles.screen}
    >
      {isVisible && (
        <>
          <View style={styles.hero}>
            <View style={styles.portrait} />
            <View style={styles.lines}>
              <View style={[styles.bar, styles.barName]} />
              <View style={[styles.bar, styles.barMood]} />
              <View style={styles.button} />
            </View>
          </View>
          {CARDS.map(card => (
            <View key={card} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon} />
                <View style={[styles.bar, styles.barTitle]} />
              </View>
              <View style={[styles.bar, styles.barLong]} />
              <View style={[styles.bar, styles.barMedium]} />
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, gap: social.card.gap },
    hero: {
      flexDirection: 'row',
      gap: spacing.md,
      padding: spacing.md,
      backgroundColor: c.surface,
    },
    portrait: {
      width: social.portrait.size,
      height: social.portrait.size,
      borderRadius: social.portrait.radius,
      backgroundColor: c.surfaceVariant,
    },
    lines: { flex: 1, gap: spacing.ms, paddingTop: spacing.sm },
    bar: { height: 14, borderRadius: radius.sm, backgroundColor: c.surfaceVariant },
    barName: { width: '60%', height: 20 },
    barMood: { width: '85%' },
    button: {
      width: '55%',
      height: sizes.buttonHeightSmall,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
    card: {
      marginHorizontal: social.card.marginHorizontal,
      padding: social.card.paddingHorizontal,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
      gap: spacing.ms,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    cardIcon: {
      width: social.card.headerIcon,
      height: social.card.headerIcon,
      borderRadius: social.card.headerIcon / 2,
      backgroundColor: c.surfaceVariant,
    },
    barTitle: { width: '40%' },
    barLong: { width: '90%' },
    barMedium: { width: '70%' },
  });
