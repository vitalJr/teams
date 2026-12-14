import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  elevation,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

export type Segment<Key extends string> = { key: Key; label: string };

type SegmentedControlProps<Key extends string> = {
  segments: readonly Segment<Key>[];
  selectedKey: Key;
  onChange: (key: Key) => void;
};

/** Abas internas de uma tela, como Recebidos/Enviados (components.md §9). */
export function SegmentedControl<Key extends string>({
  segments,
  selectedKey,
  onChange,
}: SegmentedControlProps<Key>) {
  const styles = useThemedStyles(createStyles);
  const { isDark } = useTheme();

  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {segments.map(segment => {
        const isSelected = segment.key === selectedKey;
        return (
          <Pressable
            key={segment.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(segment.key)}
            style={({ pressed }) => [
              styles.segment,
              isSelected &&
                (isDark ? styles.selectedDark : styles.selectedLight),
              pressed && !isSelected && styles.pressed,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                isSelected &&
                  (isDark ? styles.labelSelectedDark : styles.labelSelected),
              ]}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
    segment: {
      flex: 1,
      minHeight: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.sm,
      borderRadius: radius.pill,
    },
    selectedLight: { backgroundColor: c.surface, ...elevation.level1 },
    selectedDark: { backgroundColor: c.primaryContainer },
    pressed: { backgroundColor: c.pressedOverlay },
    label: { ...typography.labelSmall, color: c.onSurfaceVariant },
    labelSelected: { color: c.onSurface },
    labelSelectedDark: { color: c.onPrimaryContainer },
  });
