import { useCallback } from 'react';
import {
  subscribeChatSummary,
  type ChatPartnerCopy,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** `name` e `lastMessageId` do meu resumo de qualquer conversa (`null` sem resumo). */
export function useChatSummary(chatId: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<ChatPartnerCopy | null>>(
      (onData, onError) => subscribeChatSummary(uid, chatId, onData, onError),
      [uid, chatId],
    ),
  );
}
