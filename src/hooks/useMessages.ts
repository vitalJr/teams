import { useCallback } from 'react';
import type { Message } from '../modules/chat/chat.schema';
import { subscribeMessages } from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Últimas mensagens entre o usuário logado e `partnerUid`, em tempo real. */
export function useMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<Message[]>>(
      (onData, onError) => subscribeMessages(uid, partnerUid, onData, onError),
      [uid, partnerUid],
    ),
  );
}
