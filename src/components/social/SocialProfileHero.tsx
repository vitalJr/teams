import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar } from '../ui';

type SocialProfileHeroProps = {
  name: string;
  uid: string;
  photo?: string;
  /** Humor entre aspas; some quando vazio (FR-SOC-001). */
  mood?: string;
  /** Botão principal: "Enviar mensagem" (contato) ou "Editar perfil" (meu). */
  action: ReactNode;
};

/** Topo do perfil social: retrato, nome, Humor e a ação principal (design social §5, SOC-01). */
export function SocialProfileHero({
  name,
  uid,
  photo,
  mood,
  action,
}: SocialProfileHeroProps) {
  const styles = useThemedStyles(createStyles);
  const quotedMood = mood === undefined ? undefined : `“${mood}”`;

  return (
    <View style={styles.hero}>
      <Avatar name={name} uid={uid} photo={photo} size="xl" shape="portrait" />
      <View style={styles.details}>
        <View
          accessible
          accessibilityLabel={
            quotedMood === undefined ? name : `${name}, humor: ${mood}`
          }
        >
          <Text style={styles.name}>{name}</Text>
          {quotedMood !== undefined && (
            <Text style={styles.mood}>{quotedMood}</Text>
          )}
        </View>
        <View style={styles.action}>{action}</View>
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    hero: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
      padding: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.outlineVariant,
    },
    details: { flex: 1, gap: spacing.xs },
    name: { ...typography.headline, color: c.onSurface },
    mood: {
      ...typography.body,
      fontStyle: 'italic',
      color: c.onSurfaceVariant,
    },
    action: { marginTop: spacing.sm, alignItems: 'flex-start' },
  });
