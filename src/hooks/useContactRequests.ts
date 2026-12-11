import { useCallback } from 'react';
import type { ContactRequest } from '../modules/contacts/contacts.schema';
import {
  subscribeContactRequests,
  visibleReceivedRequests,
} from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import { useNow } from './useNow';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/**
 * Pedidos recebidos pendentes e não vencidos, do mais recente para o mais
 * antigo, em tempo real (BR-REQ-010, FR-UNR-005).
 */
export function useContactRequests(): SubscriptionResult<ContactRequest[]> {
  const { uid } = useCurrentUser();
  const now = useNow();
  const requests = useSubscription(
    useCallback<Subscribe<ContactRequest[]>>(
      (onData, onError) => subscribeContactRequests(uid, onData, onError),
      [uid],
    ),
  );
  return requests.status === 'ready'
    ? { ...requests, data: visibleReceivedRequests(requests.data, now) }
    : requests;
}

/** Badge da aba Pedidos: o mesmo número da lista (0 enquanto carrega ou com erro). */
export function usePendingRequestsCount(): number {
  const requests = useContactRequests();
  return requests.status === 'ready' ? requests.data.length : 0;
}
