import { useCallback } from 'react';
import type { DirectConversation } from '../modules/chat/chat.schema';
import { subscribeConversations } from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Conversas do usuário logado, da mais recente para a mais antiga. */
export function useConversations() {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<DirectConversation[]>>(
      (onData, onError) => subscribeConversations(uid, onData, onError),
      [uid],
    ),
  );
}
