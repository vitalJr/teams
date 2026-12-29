import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useDelayedVisibility } from '../../hooks/useDelayedVisibility';
import { useThemedStyles } from '../../hooks/useTheme';
import { social } from '../socialTokens';
import { motion, radius, sizes, spacing, type ColorTokens } from '../theme';

const CARDS = [0, 1];
const PHOTO_PLACEHOLDER_HEIGHT = 180;

/** Carregando as Novidades: 2 cartões de postagem, depois de 150 ms (design social §4). */
export function PostListSkeleton() {
  const styles = useThemedStyles(createStyles);
  const isVisible = useDelayedVisibility(motion.skeletonDelayMs);

  return (
    <View
      accessible
      accessibilityLabel="Carregando"
      accessibilityState={{ busy: true }}
      style={styles.screen}
    >
      {isVisible &&
        CARDS.map(card => (
          <View key={card} style={styles.card}>
            <View style={styles.header}>
              <View style={styles.avatar} />
              <View style={styles.lines}>
                <View style={[styles.bar, styles.barName]} />
                <View style={[styles.bar, styles.barDate]} />
              </View>
            </View>
            <View style={[styles.bar, styles.barText]} />
            <View style={styles.photo} />
          </View>
        ))}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, gap: social.card.gap, paddingTop: spacing.ms },
    card: {
      marginHorizontal: social.card.marginHorizontal,
      padding: social.card.paddingHorizontal,
      gap: spacing.ms,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    avatar: {
      width: sizes.avatar.md,
      height: sizes.avatar.md,
      borderRadius: sizes.avatar.md / 2,
      backgroundColor: c.surfaceVariant,
    },
    lines: { flex: 1, gap: spacing.xs },
    bar: { height: 14, borderRadius: radius.sm, backgroundColor: c.surfaceVariant },
    barName: { width: '50%', height: 16 },
    barDate: { width: '30%', height: 12 },
    barText: { width: '95%' },
    photo: {
      height: PHOTO_PLACEHOLDER_HEIGHT,
      borderRadius: social.postPhoto.radius,
      backgroundColor: c.surfaceVariant,
    },
  });
