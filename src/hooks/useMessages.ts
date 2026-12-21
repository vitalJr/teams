import { useCallback } from 'react';
import { combineSubscriptions } from '../lib/combine-subscriptions';
import type { Message } from '../modules/chat/chat.schema';
import { subscribeMessages } from '../modules/chat/chat.service';
import { subscribeHiddenMessages } from '../modules/chat/hidden-messages.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Página mais recente e os ids que apaguei para mim (W16) na mesma conversa. */
export type LiveMessages = {
  messages: Message[];
  hiddenIds: ReadonlySet<string>;
};

/**
 * Últimas mensagens entre o usuário logado e `partnerUid`, em tempo real, com
 * as que apaguei para mim. Só fica pronto quando os dois chegam: uma mensagem
 * escondida nunca aparece por um instante. Os dois listeners fecham juntos.
 */
export function useMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<LiveMessages>>(
      (onData, onError) =>
        combineSubscriptions<Message[], ReadonlySet<string>>(
          (onMessages, onMessagesError) =>
            subscribeMessages(uid, partnerUid, onMessages, onMessagesError),
          (onHidden, onHiddenError) =>
            subscribeHiddenMessages(uid, partnerUid, onHidden, onHiddenError),
          (messages, hiddenIds) => onData({ messages, hiddenIds }),
          onError,
        ),
      [uid, partnerUid],
    ),
  );
}
