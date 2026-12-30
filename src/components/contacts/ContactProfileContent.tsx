import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRecordVisit } from '../../hooks/useRecordVisit';
import { useSocialProfile } from '../../hooks/useSocialProfile';
import { useThemedStyles } from '../../hooks/useTheme';
import type { ContactProfileDetails } from '../../lib/contact-profile';
import { sizes, spacing, type ColorTokens } from '../theme';
import { Button, ProfileHeader } from '../ui';
import { ChatOptionsButton } from '../chat/ChatOptionsButton';
import { ScrapsCard } from '../social/ScrapsCard';
import { PhotosCard } from '../social/PhotosCard';
import { TestimonialsCard } from '../social/TestimonialsCard';
import { SocialProfileView } from '../social/SocialProfileView';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import {
  ACCOUNT_DELETED_MESSAGE,
  DELETED_USER_NAME,
} from '../../lib/deleted-users';
import { ProfileNote } from './ProfileNote';
import { ContactActionsSheet } from './ContactActionsSheet';

type ContactProfileContentProps = {
  uid: string;
  details: ContactProfileDetails;
  isContact: boolean;
  /** Liga a região viva (Android) só depois de exibir como contato (§12.8). */
  announcesChanges: boolean;
  /** Sem "Bloquear {nome}" quando eu já bloqueei a pessoa (§12.2). */
  canBlock: boolean;
  onSendMessage: () => void;
  onRemove: () => void;
  onBlock: () => void;
};

/**
 * Perfil de uma conta excluída (P-DEL-D1 = A): avatar genérico, "Usuário
 * excluído" e "Esta conta foi excluída.", sem e-mail e sem ações.
 */
export function DeletedProfileContent({ uid }: { uid: string }) {
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        name={DELETED_USER_NAME}
        uid={uid}
        isDeleted
        // A troca com a tela aberta é anunciada pela tela (P-DEL-D1).
        action={
          <ProfileNote
            icon="person-outline"
            message={ACCOUNT_DELETED_MESSAGE}
          />
        }
      />
    </ScrollView>
  );
}

/**
 * Corpo da tela Perfil do contato (screens.md §12.2). Contato: perfil social
 * (FR-SOC-002), com "Remover contato" e "Bloquear" no "…" do cabeçalho
 * (D-SOC-10). Não contato: só nome, foto e o aviso, sem conteúdo social.
 */
export function ContactProfileContent({
  uid,
  details,
  isContact,
  announcesChanges,
  canBlock,
  onSendMessage,
  onRemove,
  onBlock,
}: ContactProfileContentProps) {
  if (isContact) {
    return (
      <SocialContactProfile
        uid={uid}
        details={details}
        canBlock={canBlock}
        onSendMessage={onSendMessage}
        onRemove={onRemove}
        onBlock={onBlock}
      />
    );
  }
  return (
    <FormerContactProfile
      uid={uid}
      details={details}
      announcesChanges={announcesChanges}
    />
  );
}

/** Perfil social do contato: topo, "Sobre" e o "…" com remover e bloquear. */
function SocialContactProfile({
  uid,
  details,
  canBlock,
  onSendMessage,
  onRemove,
  onBlock,
}: Omit<ContactProfileContentProps, 'isContact' | 'announcesChanges'>) {
  const socialProfile = useSocialProfile(uid);
  useRecordVisit(uid);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  useContactMenuButton(useCallback(() => setIsMenuOpen(true), []));

  return (
    <>
      <SocialProfileView
        socialProfile={socialProfile}
        name={details.name}
        uid={uid}
        photo={details.photo}
        isOwn={false}
        sections={
          <>
            <ScrapsCard ownerUid={uid} ownerName={details.name} isOwn={false} />
            <TestimonialsCard
              ownerUid={uid}
              ownerName={details.name}
              isOwn={false}
            />
            <PhotosCard ownerUid={uid} ownerName={details.name} />
          </>
        }
        action={
          <Button
            title="Enviar mensagem"
            icon="chatbubble-outline"
            size="sm"
            accessibilityLabel={`Enviar mensagem para ${details.name}`}
            onPress={onSendMessage}
          />
        }
      />
      <ContactActionsSheet
        contactName={isMenuOpen ? details.name : null}
        onRemove={onRemove}
        onBlock={canBlock ? onBlock : undefined}
        onClose={() => setIsMenuOpen(false)}
      />
    </>
  );
}

/** "…" no cabeçalho enquanto o perfil é de um contato; some ao sair do estado. */
function useContactMenuButton(onOpen: () => void) {
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <ChatOptionsButton onPress={onOpen} />,
    });
    return () => navigation.setOptions({ headerRight: undefined });
  }, [navigation, onOpen]);
}

/** Quem não é mais contato: nome, foto e "Vocês não são mais contatos." (§12.5). */
function FormerContactProfile({
  uid,
  details,
  announcesChanges,
}: {
  uid: string;
  details: ContactProfileDetails;
  announcesChanges: boolean;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        name={details.name}
        uid={uid}
        subtitle={details.email}
        photo={details.photo}
        action={
          <View accessibilityLiveRegion={announcesChanges ? 'polite' : 'none'}>
            <ProfileNote
              icon="person-remove-outline"
              message={NOT_CONTACTS_MESSAGE}
            />
          </View>
        }
      />
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada (screens.md §10 e §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      paddingBottom: spacing.lg,
    },
  });
