import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useThemedStyles } from '../../hooks/useTheme';
import { motion, radius, sizes, spacing, type ColorTokens } from '../theme';

const ROWS = [0, 1, 2, 3, 4, 5, 6];
const PULSE_MS = motion.duration.slow * 3;

/** Carregamento de lista: linhas com o desenho do `ListItem` (D15). */
export function SkeletonList() {
  const styles = useThemedStyles(createStyles);
  const isReduceMotion = useReduceMotion();
  const isVisible = useDelayedVisibility(motion.skeletonDelayMs);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isVisible || isReduceMotion) {
      opacity.setValue(1);
      return undefined;
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: PULSE_MS / 2,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: PULSE_MS / 2,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [isVisible, isReduceMotion, opacity]);

  return (
    <View
      accessible
      accessibilityLabel="Carregando"
      accessibilityState={{ busy: true }}
      style={styles.list}
    >
      {isVisible && (
        <Animated.View style={{ opacity }}>
          {ROWS.map(row => (
            <View key={row} style={styles.row}>
              <View style={styles.avatar} />
              <View style={styles.lines}>
                <View style={[styles.bar, styles.barTitle]} />
                <View style={[styles.bar, styles.barSubtitle]} />
              </View>
            </View>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

/** Só mostra depois de `delayMs`, para não "piscar" em respostas rápidas. */
function useDelayedVisibility(delayMs: number): boolean {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return isVisible;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    list: { flex: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      minHeight: sizes.listItemMinHeight,
      paddingHorizontal: spacing.md,
    },
    avatar: {
      width: sizes.avatar.md,
      height: sizes.avatar.md,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
    lines: { flex: 1, gap: spacing.sm },
    bar: { borderRadius: radius.sm, backgroundColor: c.surfaceVariant },
    barTitle: { height: 14, width: '55%' },
    barSubtitle: { height: 12, width: '80%' },
  });
