import { useCallback } from 'react';
import { subscribeChatUnreadCount } from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Meu contador de não lidas da conversa `chatId` (1:1 ou grupo). */
export function useUnreadCount(chatId: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<number>>(
      (onData, onError) =>
        subscribeChatUnreadCount(uid, chatId, onData, onError),
      [uid, chatId],
    ),
  );
}
