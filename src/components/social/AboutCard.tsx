import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { RICH_PROFILE_LABELS, type RichProfile } from '../../lib/rich-profile';
import { spacing, typography, type ColorTokens } from '../theme';
import { Button } from '../ui';
import { SectionCard } from './SectionCard';

export const ABOUT_CARD_TITLE = 'Sobre';
export const EMPTY_OWN_PROFILE_TITLE = 'Conte um pouco sobre você';
export const EMPTY_OWN_PROFILE_TEXT =
  'Escreva "Sobre mim", "Humor" e "Interesses". Só seus contatos veem.';
export const FILL_PROFILE_LABEL = 'Preencher perfil';

/** Cartão "Sobre": "Sobre mim" e "Interesses"; campo vazio não aparece (FR-SOC-001). */
export function AboutCard({ profile }: { profile: RichProfile }) {
  return (
    <SectionCard icon="person-outline" title={ABOUT_CARD_TITLE}>
      <AboutField label={RICH_PROFILE_LABELS.aboutMe} text={profile.aboutMe} />
      <AboutField
        label={RICH_PROFILE_LABELS.interests}
        text={profile.interests}
      />
    </SectionCard>
  );
}

function AboutField({ label, text }: { label: string; text?: string }) {
  const styles = useThemedStyles(createStyles);
  if (text === undefined) {
    return null;
  }
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`}>
      <Text style={styles.label}>{label.toUpperCase()}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

/** Meu perfil vazio: convite para preencher (design social, SOC-01). */
export function EmptyOwnProfileCard({ onFill }: { onFill: () => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <SectionCard icon="person-outline">
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {EMPTY_OWN_PROFILE_TITLE}
      </Text>
      <Text style={styles.emptyText}>{EMPTY_OWN_PROFILE_TEXT}</Text>
      <View style={styles.emptyAction}>
        <Button
          title={FILL_PROFILE_LABEL}
          variant="tonal"
          size="sm"
          onPress={onFill}
        />
      </View>
    </SectionCard>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    label: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      letterSpacing: 0.5,
    },
    text: { ...typography.body, color: c.onSurface },
    emptyTitle: { ...typography.title, color: c.onSurface },
    emptyText: { ...typography.bodySmall, color: c.onSurfaceVariant },
    emptyAction: { alignItems: 'flex-start', marginTop: spacing.xs },
  });
