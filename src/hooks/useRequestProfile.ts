import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import {
  isLiveLossOfRequest,
  keepsShownView,
  readsPublicProfile,
  REQUEST_NOT_PENDING_MESSAGE,
  requestProfileDetails,
  requestProfileView,
  type RequestCopy,
  type RequestProfileDetails,
  type RequestProfileView,
} from '../lib/request-profile';
import { useBlockUser } from './useBlockUser';
import { useContactProfile } from './useContactProfile';
import { useContactRequests, useSentRequests } from './useContactRequests';
import { usePublicProfiles } from './usePublicProfiles';
import { useRequestActions, type RequestAction } from './useRequestActions';
import type { SubscriptionResult } from './useSubscription';

type Shown = { view: RequestProfileView; details: RequestProfileDetails };

/**
 * Tela de perfil aberta de Pedidos (screens.md §12.11, FR-PRF-004). O estado
 * vem só das listas de contatos, recebidos e enviados (BR-PRF-015), nunca do
 * erro do perfil público, que é desligado fora dos pedidos pendentes. Como
 * contato, a tela usa o Perfil do contato (`contact`). `onLeave` volta para
 * Pedidos depois de recusar, cancelar ou bloquear (Q-PRF-8 = A).
 */
export function useRequestProfile({
  contactId,
  openedWith,
  openedWithEmail,
  onLeave,
}: {
  contactId: string;
  openedWith: string;
  openedWithEmail: string | undefined;
  onLeave: () => void;
}) {
  const contact = useContactProfile(contactId, openedWith);
  const receivedList = useContactRequests();
  const sentList = useSentRequests();
  const receivedCopy = findById(receivedList, contactId);
  const sentCopy = findById(sentList, contactId);
  const { accept, decline, cancel, pendingAction } = useRequestActions();
  const { confirmBlock, isBlocking } = useBlockUser();

  const [hasBeenContact, setHasBeenContact] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isAwaitingContact, setIsAwaitingContact] = useState(false);
  const [lastCopy, setLastCopy] = useState<RequestCopy>({
    name: openedWith,
    email: openedWithEmail ?? '',
  });

  const liveView = requestProfileView({
    contactState: contact.state,
    receivedStatus: receivedList.status,
    sentStatus: sentList.status,
    hasReceived: receivedCopy !== undefined,
    hasSent: sentCopy !== undefined,
    hasBeenContact,
  });
  const publicPeople = usePublicProfiles(
    readsPublicProfile(liveView) ? [contactId] : [],
  );
  const copy: RequestCopy = receivedCopy ?? sentCopy ?? lastCopy;
  const liveDetails = requestProfileDetails({
    isPending: readsPublicProfile(liveView),
    publicPerson: publicPeople.get(contactId),
    copy,
  });

  const action: RequestAction | 'block' | undefined = isBlocking(contactId)
    ? 'block'
    : pendingAction(contactId);
  const isFrozen = keepsShownView({
    isActing: action !== undefined,
    isLeaving,
    isAwaitingContact,
    view: liveView,
  });
  const [shown, setShown] = useState<Shown>({
    view: liveView,
    details: liveDetails,
  });
  const displayed: Shown = isFrozen
    ? shown
    : { view: liveView, details: liveDetails };

  // A última cópia vista fica para quando o pedido some (§12.11.3).
  const copyName = receivedCopy?.name ?? sentCopy?.name;
  const copyEmail = receivedCopy?.email ?? sentCopy?.email;
  useEffect(() => {
    if (copyEmail !== undefined) {
      setLastCopy({ name: copyName, email: copyEmail });
    }
  }, [copyName, copyEmail]);

  const { name, email, photo } = liveDetails;
  useEffect(() => {
    if (!isFrozen) {
      setShown({ view: liveView, details: { name, email, photo } });
    }
  }, [isFrozen, liveView, name, email, photo]);

  useEffect(() => {
    if (displayed.view === 'contact') {
      setHasBeenContact(true);
    }
    if (liveView === 'contact') {
      setIsAwaitingContact(false);
    }
  }, [displayed.view, liveView]);

  const announcesChanges = useLossOfRequestAnnouncement(displayed.view);

  const leave = () => {
    setIsLeaving(true);
    onLeave();
  };
  const details = displayed.details;

  return {
    view: displayed.view,
    details,
    /** Dados e ações do Perfil do contato, para `contact` e `notContact`. */
    contact,
    action,
    announcesChanges,
    errorMessage:
      contact.errorMessage ||
      listErrorMessage(receivedList) ||
      listErrorMessage(sentList),
    retry: () => {
      contact.retry();
      receivedList.retry();
      sentList.retry();
    },
    accept: () => {
      if (receivedCopy !== undefined) {
        accept(
          { ...receivedCopy, name: details.name },
          { offerChat: false, onDone: () => setIsAwaitingContact(true) },
        );
      }
    },
    decline: () => {
      if (receivedCopy !== undefined) {
        decline({ ...receivedCopy, name: details.name }, { onDone: leave });
      }
    },
    cancel: () => {
      if (sentCopy !== undefined) {
        cancel({ ...sentCopy, name: details.name }, { onDone: leave });
      }
    },
    // A cópia do pedido vai no bloqueio (W9), como em Pedidos; um Alert
    // aberto bloqueia mesmo se o pedido sumir (BR-CON-009).
    block: () =>
      confirmBlock(
        { id: contactId, name: details.name, email: copy.email },
        details.name,
        { onDone: leave },
      ),
  };
}

function findById<T extends { id: string }>(
  list: SubscriptionResult<T[]>,
  id: string,
): T | undefined {
  return list.status === 'ready'
    ? list.data.find(item => item.id === id)
    : undefined;
}

const listErrorMessage = (list: SubscriptionResult<unknown>): string =>
  list.status === 'error' ? list.message : '';

/**
 * Anuncia a troca ao vivo para "Este pedido não está mais pendente."
 * (§12.11.7): no iOS por `announceForAccessibility`; no Android pela região
 * viva, ligada só depois que a tela mostrou um pedido pendente.
 */
function useLossOfRequestAnnouncement(view: RequestProfileView) {
  const [hasBeenPending, setHasBeenPending] = useState(false);

  useEffect(() => {
    if (view === 'received' || view === 'sent') {
      setHasBeenPending(true);
    }
    if (Platform.OS === 'ios' && isLiveLossOfRequest(hasBeenPending, view)) {
      AccessibilityInfo.announceForAccessibility(REQUEST_NOT_PENDING_MESSAGE);
    }
  }, [view, hasBeenPending]);

  return hasBeenPending;
}
