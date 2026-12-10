import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type TextInputProps,
} from 'react-native';
import { colors, radius, spacing } from './theme';

const avatar: ImageSourcePropType = require('../../img/usuario.png');

type ButtonProps = {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
  variant?: 'primary' | 'light';
};

export function Button({
  title,
  onPress,
  isLoading = false,
  variant = 'primary',
}: ButtonProps) {
  const isLight = variant === 'light';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isLoading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isLight && styles.buttonLight,
        (pressed || isLoading) && styles.buttonPressed,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator
          color={isLight ? colors.primary : colors.textOnPrimary}
        />
      ) : (
        <Text style={[styles.buttonText, isLight && styles.buttonTextLight]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function TextField(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

export function ErrorText({ message }: { message: string | null }) {
  if (message === null) {
    return null;
  }
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  );
}

type ListItemProps = {
  title: string;
  subtitle: string;
  onPress?: () => void;
  right?: React.ReactNode;
};

export function ListItem({ title, subtitle, onPress, right }: ListItemProps) {
  return (
    <Pressable
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
    >
      <Image source={avatar} style={styles.avatar} />
      <View style={styles.itemText}>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.itemSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

type EmptyStateProps = { message: string; image?: ImageSourcePropType };

export function EmptyState({ message, image }: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      {image !== undefined && (
        <Image source={image} style={styles.emptyImage} />
      )}
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

export function LoadingView() {
  return (
    <View style={styles.empty}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** Faz o EmptyState de uma FlatList vazia ocupar a tela toda. */
export const listStyles = StyleSheet.create({ emptyContent: { flexGrow: 1 } });

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonLight: { backgroundColor: colors.background },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: colors.textOnPrimary, fontSize: 16, fontWeight: '700' },
  buttonTextLight: { color: colors.primary },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  error: {
    color: colors.error,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  itemPressed: { backgroundColor: colors.background },
  avatar: { width: 52, height: 52, borderRadius: 26, marginRight: spacing.md },
  itemText: { flex: 1 },
  itemTitle: { fontSize: 17, color: colors.text, fontWeight: '600' },
  itemSubtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyImage: { width: 140, height: 140, marginBottom: spacing.md },
  emptyText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
});
