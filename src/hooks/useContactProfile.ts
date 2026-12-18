import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import {
  contactProfileDetails,
  contactProfileState,
  isLiveLossOfContact,
  NOT_CONTACTS_MESSAGE,
} from '../lib/contact-profile';
import { isInBlockedList, useBlockedUsers } from './useBlockedUsers';
import { useBlockUser } from './useBlockUser';
import { useChatAccess } from './useChatAccess';
import { useChatBlockCopy } from './useChatBlockCopy';
import { useChatPartnerCopy } from './useChatPartnerCopy';
import { useContacts } from './useContacts';
import { usePublicProfiles } from './usePublicProfiles';
import { useRemoveContact } from './useRemoveContact';

/**
 * Dados e ações da tela Perfil do contato (screens.md §12, FR-PRF-003).
 * `openedWith` é o nome exibido na origem, usado só como reserva. Remover e
 * bloquear usam os mesmos hooks e confirmações de Contatos e do chat.
 */
export function useContactProfile(contactId: string, openedWith: string) {
  const contacts = useContacts();
  const access = useChatAccess(contactId);
  const state = contactProfileState(contacts.status, access);
  const isContact = state === 'contact';
  const summary = useChatPartnerCopy(contactId);
  // Só como contato: quem não é mais contato fica com iniciais (BR-PRF-005).
  const publicProfiles = usePublicProfiles(isContact ? [contactId] : []);
  const blockedUsers = useBlockedUsers();
  const blockCopy = useChatBlockCopy(contactId);
  const removeContact = useRemoveContact();
  const { confirmBlock } = useBlockUser();

  const details = contactProfileDetails({
    isContact,
    openedWith,
    publicPerson: publicProfiles.get(contactId),
    contact:
      contacts.status === 'ready'
        ? contacts.data.find(candidate => candidate.id === contactId)
        : undefined,
    summary: summary.status === 'ready' ? summary.data : undefined,
  });

  const announcesChanges = useLossOfContactAnnouncement(state);

  return {
    state,
    retry: contacts.retry,
    errorMessage: contacts.status === 'error' ? contacts.message : '',
    details,
    announcesChanges,
    canBlock: !isInBlockedList(blockedUsers, contactId),
    remove: () => removeContact({ id: contactId, name: details.name }),
    // O nome da tela aparece na confirmação; a cópia guardada vem do resumo
    // ou do contato (W9), como no chat.
    block: () => confirmBlock({ id: contactId, ...blockCopy }, details.name),
  };
}

/**
 * Anuncia a troca ao vivo para "Vocês não são mais contatos." (§12.8): no iOS
 * por `announceForAccessibility`; no Android pela região viva, ligada só
 * depois que a tela foi exibida como contato (o retorno diz se está ligada).
 */
function useLossOfContactAnnouncement(
  state: ReturnType<typeof contactProfileState>,
) {
  const [hasBeenContact, setHasBeenContact] = useState(false);

  useEffect(() => {
    if (state === 'contact') {
      setHasBeenContact(true);
    }
    if (Platform.OS === 'ios' && isLiveLossOfContact(hasBeenContact, state)) {
      AccessibilityInfo.announceForAccessibility(NOT_CONTACTS_MESSAGE);
    }
  }, [state, hasBeenContact]);

  return hasBeenContact;
}
