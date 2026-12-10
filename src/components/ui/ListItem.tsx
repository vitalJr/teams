import React, { type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { images } from '../images';
import { spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

type ListItemProps = {
  title: string;
  subtitle: string;
  onPress?: () => void;
  right?: ReactNode;
};

export function ListItem({ title, subtitle, onPress, right }: ListItemProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Image source={images.avatar} style={styles.avatar} />
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.outlineVariant,
    },
    pressed: { backgroundColor: c.background },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      marginRight: spacing.md,
    },
    text: { flex: 1 },
    title: { fontSize: 17, color: c.onSurface, fontWeight: '600' },
    subtitle: { fontSize: 14, color: c.onSurfaceVariant, marginTop: 2 },
  });
