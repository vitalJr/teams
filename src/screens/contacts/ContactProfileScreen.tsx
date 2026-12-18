import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ContactProfileContent } from '../../components/contacts/ContactProfileContent';
import { motion, type ColorTokens } from '../../components/theme';
import { ConnectionBanner, ErrorState, LoadingView } from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useContactProfile } from '../../hooks/useContactProfile';
import { useDelayedVisibility } from '../../hooks/useDelayedVisibility';
import { useThemedStyles } from '../../hooks/useTheme';
import type { RootScreenProps } from '../../navigation/types';

/** Perfil do contato (screens.md §12, FR-PRF-003). */
export function ContactProfileScreen({
  navigation,
  route,
}: RootScreenProps<'ContactProfile'>) {
  const { contactId, name: openedWith, from } = route.params;
  const styles = useThemedStyles(createStyles);
  const isOffline = useIsOffline();
  const profile = useContactProfile(contactId, openedWith);
  // Spinner só depois de 150 ms (D15): os contatos costumam vir do cache.
  const isSpinnerVisible = useDelayedVisibility(motion.skeletonDelayMs);

  // Vindo do chat, volta para ele; vindo de Contatos, o chat substitui o
  // perfil, para não criar o ciclo Perfil ↔ Chat (§12.4).
  const sendMessage = () => {
    if (from === 'chat') {
      navigation.goBack();
      return;
    }
    navigation.replace('Chat', { contactId, name: profile.details.name });
  };

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {profile.state === 'loading' && isSpinnerVisible && <LoadingView />}
      {profile.state === 'error' && (
        <ErrorState message={profile.errorMessage} onRetry={profile.retry} />
      )}
      {(profile.state === 'contact' || profile.state === 'notContact') && (
        <ContactProfileContent
          uid={contactId}
          details={profile.details}
          isContact={profile.state === 'contact'}
          announcesChanges={profile.announcesChanges}
          canBlock={profile.canBlock}
          onSendMessage={sendMessage}
          onRemove={profile.remove}
          onBlock={profile.block}
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
