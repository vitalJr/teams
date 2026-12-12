import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar } from './Avatar';

type ProfileHeaderProps = {
  name: string;
  /** uid (ou id do grupo): define a cor do avatar. */
  uid: string;
  /** Linha abaixo do nome (e-mail, ou "{n} membros" num grupo). */
  subtitle: string;
};

/** Bloco centralizado com avatar `xl`, nome e e-mail (components.md §17). */
export function ProfileHeader({ name, uid, subtitle }: ProfileHeaderProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${subtitle}`}
      style={styles.container}
    >
      <Avatar name={name} uid={uid} size="xl" />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      gap: spacing.xs,
      padding: spacing.lg,
    },
    name: {
      ...typography.headline,
      color: c.onSurface,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    subtitle: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
