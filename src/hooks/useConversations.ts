import { useCallback } from 'react';
import type { DirectConversation } from '../modules/chat/chat.schema';
import {
  subscribeConversations,
  subscribeUnreadConversationsCount,
} from '../modules/chat/chat.service';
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

/** Quantas conversas têm não lidas, para o ícone de conversas de Novidades (0 enquanto carrega ou com erro). */
export function useUnreadConversationsCount(): number {
  const { uid } = useCurrentUser();
  const count = useSubscription(
    useCallback<Subscribe<number>>(
      (onData, onError) =>
        subscribeUnreadConversationsCount(uid, onData, onError),
      [uid],
    ),
  );
  return count.status === 'ready' ? count.data : 0;
}
