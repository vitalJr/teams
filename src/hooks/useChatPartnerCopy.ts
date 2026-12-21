import { useCallback } from 'react';
import {
  subscribeChatPartnerCopy,
  type ChatPartnerCopy,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/** `name`/`email` e `lastMessageId` do meu resumo da conversa com `partnerUid`, em tempo real (`null` sem resumo). */
export function useChatPartnerCopy(
  partnerUid: string,
): SubscriptionResult<ChatPartnerCopy | null> {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<ChatPartnerCopy | null>>(
      (onData, onError) =>
        subscribeChatPartnerCopy(uid, partnerUid, onData, onError),
      [uid, partnerUid],
    ),
  );
}
