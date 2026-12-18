import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import type { ContactProfileDetails } from '../../lib/contact-profile';
import { sizes, spacing, type ColorTokens } from '../theme';
import { Button, ProfileHeader, SettingsGroup, SettingsRow } from '../ui';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { ProfileNote } from './ProfileNote';
import { REMOVE_CONTACT_LABEL } from './ContactActionsSheet';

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

/** Corpo da tela Perfil do contato: cabeçalho, ação principal e ações do contato (screens.md §12.2). */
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
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        name={details.name}
        uid={uid}
        subtitle={details.email}
        photo={details.photo}
        action={
          // O mesmo contêiner nos dois estados: a troca ao vivo é lida no Android.
          <View accessibilityLiveRegion={announcesChanges ? 'polite' : 'none'}>
            {isContact ? (
              <Button
                title="Enviar mensagem"
                icon="chatbubble-outline"
                variant="tonal"
                fullWidth={false}
                accessibilityLabel={`Enviar mensagem para ${details.name}`}
                onPress={onSendMessage}
              />
            ) : (
              <ProfileNote
                icon="person-remove-outline"
                message={NOT_CONTACTS_MESSAGE}
              />
            )}
          </View>
        }
      />
      {isContact && (
        <SettingsGroup>
          <SettingsRow
            icon="person-remove-outline"
            title={REMOVE_CONTACT_LABEL}
            isDestructive
            hasDivider={canBlock}
            onPress={onRemove}
          />
          {canBlock && (
            <SettingsRow
              icon="ban-outline"
              title={`Bloquear ${details.name}`}
              isDestructive
              onPress={onBlock}
            />
          )}
        </SettingsGroup>
      )}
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
