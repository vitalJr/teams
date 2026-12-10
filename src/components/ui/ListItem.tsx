import React, { type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { images } from '../images';
import { colors, spacing } from '../theme';

type ListItemProps = {
  title: string;
  subtitle: string;
  onPress?: () => void;
  right?: ReactNode;
};

export function ListItem({ title, subtitle, onPress, right }: ListItemProps) {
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

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.background },
  avatar: { width: 52, height: 52, borderRadius: 26, marginRight: spacing.md },
  text: { flex: 1 },
  title: { fontSize: 17, color: colors.text, fontWeight: '600' },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
});
