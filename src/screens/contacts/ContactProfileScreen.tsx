import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ContactProfileContent,
  DeletedProfileContent,
} from '../../components/contacts/ContactProfileContent';
import { RequestProfileContent } from '../../components/requests/RequestProfileContent';
import { motion, type ColorTokens } from '../../components/theme';
import { ConnectionBanner, ErrorState, LoadingView } from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useContactProfile } from '../../hooks/useContactProfile';
import { useDelayedVisibility } from '../../hooks/useDelayedVisibility';
import {
  useAnnounceDeletedWhileOpen,
  useDeletedUser,
} from '../../hooks/useDeletedUsers';
import { useRequestProfile } from '../../hooks/useRequestProfile';
import {
  ACCOUNT_DELETED_MESSAGE,
  DELETED_USER_NAME,
} from '../../lib/deleted-users';
import { useThemedStyles } from '../../hooks/useTheme';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'ContactProfile'>;

/**
 * Perfil do contato (screens.md §12, FR-PRF-003). Aberto de Pedidos, mostra
 * também os estados do pedido (§12.11, FR-PRF-004).
 */
export function ContactProfileScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const isOffline = useIsOffline();
  // Conta excluída com a tela aberta ou antes (P-DEL-D1 = A): escuta o marcador.
  const isDeleted = useDeletedUser(route.params.contactId, { isLive: true });
  // A troca monta outra árvore: anunciada nos dois sistemas (P-DEL-D1).
  useAnnounceDeletedWhileOpen(
    route.params.contactId,
    `${DELETED_USER_NAME}. ${ACCOUNT_DELETED_MESSAGE}`,
  );

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {isDeleted ? (
        <DeletedProfileContent uid={route.params.contactId} />
      ) : route.params.from === 'requests' ? (
        <RequestProfileBody navigation={navigation} route={route} />
      ) : (
        <ContactProfileBody navigation={navigation} route={route} />
      )}
    </View>
  );
}

/** Aberto do chat ou de Contatos (§12). */
function ContactProfileBody({ navigation, route }: ScreenProps) {
  const { contactId, name: openedWith, from } = route.params;
  const profile = useContactProfile(contactId, openedWith);
  // Spinner só depois de 150 ms (D15): os contatos costumam vir do cache.
  const isSpinnerVisible = useDelayedVisibility(motion.skeletonDelayMs);

  if (profile.state === 'loading') {
    return isSpinnerVisible ? <LoadingView /> : null;
  }
  if (profile.state === 'error') {
    return (
      <ErrorState message={profile.errorMessage} onRetry={profile.retry} />
    );
  }
  return (
    <ContactProfileContent
      uid={contactId}
      details={profile.details}
      isContact={profile.state === 'contact'}
      announcesChanges={profile.announcesChanges}
      canBlock={profile.canBlock}
      onSendMessage={() =>
        from === 'chat'
          ? navigation.goBack()
          : openChatInstead(navigation, contactId, profile.details.name)
      }
      onRemove={profile.remove}
      onBlock={profile.block}
    />
  );
}

/** Aberto de Pedidos (§12.11): pedido recebido, enviado, não pendente ou contato. */
function RequestProfileBody({ navigation, route }: ScreenProps) {
  const { contactId, name: openedWith, email } = route.params;
  const profile = useRequestProfile({
    contactId,
    openedWith,
    openedWithEmail: email,
    // Só volta se a tela ainda está no topo (a pessoa pode ter saído antes).
    onLeave: () => {
      if (navigation.isFocused()) {
        navigation.goBack();
      }
    },
  });
  const isSpinnerVisible = useDelayedVisibility(motion.skeletonDelayMs);

  switch (profile.view) {
    case 'loading':
      return isSpinnerVisible ? <LoadingView /> : null;
    case 'error':
      return (
        <ErrorState message={profile.errorMessage} onRetry={profile.retry} />
      );
    case 'contact':
    case 'notContact':
      return (
        <ContactProfileContent
          uid={contactId}
          details={profile.contact.details}
          isContact={profile.view === 'contact'}
          announcesChanges={profile.contact.announcesChanges}
          canBlock={profile.contact.canBlock}
          onSendMessage={() =>
            openChatInstead(navigation, contactId, profile.contact.details.name)
          }
          onRemove={profile.contact.remove}
          onBlock={profile.contact.block}
        />
      );
    default:
      return (
        <RequestProfileContent
          uid={contactId}
          details={profile.details}
          view={profile.view}
          action={profile.action}
          announcesChanges={profile.announcesChanges}
          onAccept={profile.accept}
          onDecline={profile.decline}
          onBlock={profile.block}
          onCancel={profile.cancel}
        />
      );
  }
}

/**
 * "Enviar mensagem" fora do chat: o chat substitui o perfil, para não criar
 * o ciclo Perfil ↔ Chat (§12.4 e §12.11.4).
 */
function openChatInstead(
  navigation: ScreenProps['navigation'],
  contactId: string,
  name: string,
) {
  navigation.replace('Chat', { contactId, name });
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
