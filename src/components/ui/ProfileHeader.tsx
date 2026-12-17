import React, { type ReactNode } from 'react';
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
  /** Ação abaixo do e-mail (ex.: "Editar perfil"), fora do bloco lido junto. */
  action?: ReactNode;
};

/** Bloco centralizado com avatar `xl`, nome e e-mail (components.md §17). */
export function ProfileHeader({
  name,
  uid,
  subtitle,
  action,
}: ProfileHeaderProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.container}>
      <View
        accessible
        accessibilityLabel={`${name}, ${subtitle}`}
        style={styles.identity}
      >
        <Avatar name={name} uid={uid} size="xl" />
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {action !== undefined && <View style={styles.action}>{action}</View>}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { alignItems: 'center', padding: spacing.lg },
    identity: { alignItems: 'center', gap: spacing.xs },
    action: { marginTop: spacing.md },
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
