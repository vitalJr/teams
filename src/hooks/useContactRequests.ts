import { useCallback } from 'react';
import type { ContactRequest } from '../modules/contacts/contacts.schema';
import { subscribeContactRequests } from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Pedidos de contato recebidos pelo usuário logado, em tempo real. */
export function useContactRequests() {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<ContactRequest[]>>(
      (onData, onError) => subscribeContactRequests(uid, onData, onError),
      [uid],
    ),
  );
}
