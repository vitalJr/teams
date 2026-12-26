import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import { Avatar } from '../ui';

type SelectableListItemProps = {
  uid: string;
  name: string;
  email: string;
  photo?: string;
  isSelected: boolean;
  onToggle: () => void;
};

/** Contato com caixa de seleção (components.md §20): a linha inteira marca e desmarca. */
export function SelectableListItem({
  uid,
  name,
  email,
  photo,
  isSelected,
  onToggle,
}: SelectableListItemProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={`${name}, ${email}`}
      onPress={onToggle}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={name} uid={uid} photo={photo} />
      <View style={styles.texts}>
        <Text numberOfLines={1} style={styles.title}>
          {name}
        </Text>
        <Text numberOfLines={1} style={styles.subtitle}>
          {email}
        </Text>
      </View>
      <View style={[styles.box, isSelected && styles.boxSelected]}>
        {isSelected && (
          <Ionicons
            name="checkmark"
            size={iconSize.sm}
            color={colors.onPrimary}
          />
        )}
      </View>
    </Pressable>
  );
}

const BOX_SIZE = 24;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      minHeight: sizes.listItemMinHeight,
      paddingVertical: spacing.ms,
      paddingHorizontal: spacing.md,
      backgroundColor: c.surface,
    },
    pressed: { backgroundColor: c.pressedOverlay },
    texts: { flex: 1, gap: spacing.xxs },
    title: { ...typography.title, color: c.onSurface },
    subtitle: { ...typography.bodySmall, color: c.onSurfaceVariant },
    box: {
      width: BOX_SIZE,
      height: BOX_SIZE,
      borderRadius: radius.pill,
      borderWidth: 2,
      borderColor: c.outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxSelected: { backgroundColor: c.primary, borderColor: c.primary },
  });
