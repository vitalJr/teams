import { useCallback } from 'react';
import type {
  ContactRequest,
  SentRequest,
} from '../modules/contacts/contacts.schema';
import {
  subscribeContactRequests,
  subscribeSentRequests,
} from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import { useWithoutDeletedUsers } from './useWithoutDeletedUsers';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/**
 * Pedidos recebidos pendentes, do mais recente para o mais antigo, em tempo
 * real. Todos contam, sem filtro de idade (BR-REQ-010, FR-UNR-005).
 */
export function useContactRequests(): SubscriptionResult<ContactRequest[]> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<ContactRequest[]>>(
      (onData, onError) => subscribeContactRequests(uid, onData, onError),
      [uid],
    ),
  );
}

/** Pedidos enviados pendentes, do mais recente para o mais antigo (FR-REQ-002). */
export function useSentRequests(): SubscriptionResult<SentRequest[]> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<SentRequest[]>>(
      (onData, onError) => subscribeSentRequests(uid, onData, onError),
      [uid],
    ),
  );
}

/** Badge da aba Pedidos: igual a "Recebidos (n)" (0 enquanto carrega ou com erro). */
export function usePendingRequestsCount(): number {
  const requests = useWithoutDeletedUsers(useContactRequests(), {
    list: 'contactRequests',
  });
  return requests.status === 'ready' ? requests.data.length : 0;
}
