import { useNavigation } from '@react-navigation/native';
import { useEffect, useState, type ComponentProps } from 'react';
import type { ReadOnlyNotice } from '../components/chat/ReadOnlyNotice';
import { ACCOUNT_DELETED_MESSAGE } from '../lib/deleted-users';
import { readOnlyNoticeVariant } from '../lib/read-only-notice';
import type { BlockedUser } from '../modules/contacts/contacts.schema';
import { useChatPartnerCopy } from './useChatPartnerCopy';
import { useContactRequests, useSentRequests } from './useContactRequests';
import type { SubscriptionResult } from './useSubscription';
import { useUnblockUser } from './useUnblockUser';

type ReadOnlyNoticeProps = ComponentProps<typeof ReadOnlyNotice>;

const NOT_CONTACTS_MESSAGE = 'Vocês não são mais contatos.';

/** `undefined` enquanto a lista não chegou ou se falhou; senão, se `id` está nela. */
function hasItem(
  list: SubscriptionResult<ReadonlyArray<{ id: string }>>,
  id: string,
): boolean | undefined {
  return list.status === 'ready'
    ? list.data.some(item => item.id === id)
    : undefined;
}

/**
 * Props do aviso da conversa somente leitura com `contact` (FR-CON-004,
 * screens.md §22). As leituras são escutas: o aviso muda sozinho quando um
 * pedido é enviado, aceito, recusado ou cancelado, ou quando eu (des)bloqueio.
 * `blockedUsers` é a lista que o chat já escuta. `isAccountDeleted`: o outro
 * tem marcador de exclusão (vence as outras variações, S-DEL-3);
 * `announcesDeletion`: ele foi excluído com o chat aberto (§16.1, §22.2).
 */
export function useReadOnlyNotice(
  contact: { id: string; name: string },
  blockedUsers: SubscriptionResult<BlockedUser[]>,
  isAccountDeleted = false,
  announcesDeletion = false,
): ReadOnlyNoticeProps {
  const navigation = useNavigation();
  const receivedRequests = useContactRequests();
  const sentRequests = useSentRequests();
  const summary = useChatPartnerCopy(contact.id);
  const { confirmUnblock, isUnblocking } = useUnblockUser();

  const summaryEmail =
    summary.status === 'ready' ? summary.data?.email?.trim() ?? '' : undefined;
  const reads = {
    isBlockedByMe: hasItem(blockedUsers, contact.id),
    hasReceivedRequest: hasItem(receivedRequests, contact.id),
    hasSentRequest: hasItem(sentRequests, contact.id),
    summaryEmail,
  };
  const variant = readOnlyNoticeVariant({ ...reads, isAccountDeleted });

  // A primeira resolução não é anunciada; só as mudanças depois dela (§22.2).
  const isResolved = Object.values(reads).every(read => read !== undefined);
  const [announcesChanges, setAnnouncesChanges] = useState(false);
  useEffect(() => {
    if (isResolved) {
      setAnnouncesChanges(true);
    }
  }, [isResolved]);

  if (variant === 'accountDeleted') {
    // Sem ação nem status (§16.1); anunciado só quando entra com o chat aberto.
    return {
      icon: 'person-outline',
      message: ACCOUNT_DELETED_MESSAGE,
      announcesChanges: announcesDeletion,
    };
  }

  const blockedUser =
    blockedUsers.status === 'ready'
      ? blockedUsers.data.find(candidate => candidate.id === contact.id)
      : undefined;

  if (variant === 'blockedByMe' && blockedUser !== undefined) {
    const isLoading = isUnblocking(contact.id);
    return {
      icon: 'ban-outline',
      message: `Você bloqueou ${contact.name}.`,
      announcesChanges,
      action: {
        label: 'Desbloquear',
        isLoading,
        accessibilityLabel: isLoading
          ? `Desbloqueando ${contact.name}`
          : `Desbloquear ${contact.name}`,
        // O nome do cabeçalho aparece na confirmação e no Snackbar.
        onPress: () => confirmUnblock({ ...blockedUser, name: contact.name }),
      },
    };
  }

  const notice = {
    icon: 'person-remove-outline',
    message: NOT_CONTACTS_MESSAGE,
    announcesChanges,
  } as const;

  if (variant === 'viewRequest') {
    return {
      ...notice,
      action: {
        label: 'Ver pedido',
        accessibilityLabel: `Ver pedido de ${contact.name}`,
        onPress: () =>
          navigation.navigate('Home', {
            screen: 'Requests',
            params: { segment: 'received' },
          }),
      },
    };
  }
  if (variant === 'requestSent') {
    return {
      ...notice,
      status: { icon: 'time-outline', label: 'Pedido enviado' },
    };
  }
  if (variant === 'sendRequest' && summaryEmail !== undefined) {
    return {
      ...notice,
      action: {
        label: 'Enviar pedido',
        accessibilityLabel: `Enviar pedido para ${contact.name}`,
        onPress: () =>
          navigation.navigate('AddContact', { email: summaryEmail }),
      },
    };
  }
  return notice;
}
