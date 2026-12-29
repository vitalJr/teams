import React, { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SocialProfileData } from '../../hooks/useSocialProfile';
import type { SubscriptionResult } from '../../hooks/useSubscription';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  hasAboutCard,
  isRichProfileEmpty,
  type RichProfile,
} from '../../lib/rich-profile';
import { social } from '../socialTokens';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { ErrorState } from '../ui';
import { AboutCard, EmptyOwnProfileCard } from './AboutCard';
import { ProfilePostsList } from './ProfilePostsList';
import { SocialProfileHero } from './SocialProfileHero';
import { SocialProfileSkeleton } from './SocialProfileSkeleton';

export const PROFILE_LOAD_ERROR_TITLE = 'Não foi possível carregar o perfil';
export const PROFILE_LOAD_ERROR_TEXT = 'Confira sua conexão e tente de novo.';

/** Linha do contato sem nada preenchido (design social, SOC-01). */
export const emptyContactProfileText = (name: string) =>
  `${name} ainda não preencheu o perfil.`;

type SocialProfileViewProps = {
  socialProfile: SubscriptionResult<SocialProfileData>;
  name: string;
  uid: string;
  photo?: string;
  /** Meu perfil: convite para preencher no lugar da linha do contato vazio. */
  isOwn: boolean;
  /** Botão principal do topo ("Enviar mensagem" ou "Editar perfil"). */
  action: ReactNode;
  /** "Preencher perfil" do meu perfil vazio. */
  onFill?: () => void;
  /** Cartões dos passos seguintes (Recados…), abaixo de "Sobre"; somem sem acesso. */
  sections?: ReactNode;
};

/**
 * Perfil social (FR-SOC-002, design social §5): topo, cartões de seção e as
 * postagens no fim, numa lista (design social §11). Os passos seguintes
 * acrescentam os seus cartões abaixo de "Sobre".
 */
export function SocialProfileView({
  socialProfile,
  name,
  uid,
  photo,
  isOwn,
  action,
  onFill,
  sections,
}: SocialProfileViewProps) {
  const styles = useThemedStyles(createStyles);

  if (socialProfile.status === 'loading') {
    return <SocialProfileSkeleton />;
  }
  if (socialProfile.status === 'error') {
    return (
      <ErrorState
        title={PROFILE_LOAD_ERROR_TITLE}
        message={PROFILE_LOAD_ERROR_TEXT}
        onRetry={socialProfile.retry}
      />
    );
  }
  // Negado: o acesso acabou; a tela troca de estado pelas outras escutas.
  const profile =
    socialProfile.data.access === 'allowed' ? socialProfile.data.profile : null;
  const isDenied = socialProfile.data.access === 'denied';

  const hero = (
    <SocialProfileHero
      name={name}
      uid={uid}
      photo={photo}
      mood={profile?.mood}
      action={action}
    />
  );
  if (isDenied) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {hero}
      </ScrollView>
    );
  }
  return (
    <ProfilePostsList
      authorUid={uid}
      authorName={name}
      authorPhoto={photo}
      isOwn={isOwn}
      header={
        <View style={styles.header}>
          {hero}
          <ProfileSections
            profile={profile}
            name={name}
            isOwn={isOwn}
            onFill={onFill}
          />
          {sections}
        </View>
      }
    />
  );
}

function ProfileSections({
  profile,
  name,
  isOwn,
  onFill,
}: {
  profile: RichProfile | null;
  name: string;
  isOwn: boolean;
  onFill?: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  if (profile !== null && hasAboutCard(profile)) {
    return <AboutCard profile={profile} />;
  }
  if (!isRichProfileEmpty(profile)) {
    return null;
  }
  if (isOwn && onFill !== undefined) {
    return <EmptyOwnProfileCard onFill={onFill} />;
  }
  return <Text style={styles.emptyLine}>{emptyContactProfileText(name)}</Text>;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada, como o perfil do contato (screens.md §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      gap: social.card.gap,
      paddingBottom: spacing.lg,
    },
    header: { gap: social.card.gap },
    emptyLine: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      marginHorizontal: social.card.marginHorizontal,
    },
  });
