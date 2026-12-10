import { useCallback } from 'react';
import type { Contact } from '../modules/contacts/contacts.schema';
import { subscribeContacts } from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Contatos do usuário logado, em tempo real. */
export function useContacts() {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<Contact[]>>(
      (onData, onError) => subscribeContacts(uid, onData, onError),
      [uid],
    ),
  );
}
