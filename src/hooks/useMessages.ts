import { useCallback } from 'react';
import { combineSubscriptions } from '../lib/combine-subscriptions';
import { switchSubscription } from '../lib/switch-subscription';
import type { Message } from '../modules/chat/chat.schema';
import {
  subscribeClearedAt,
  subscribeMessages,
} from '../modules/chat/chat.service';
import { subscribeHiddenMessages } from '../modules/chat/hidden-messages.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/**
 * Página mais recente, os ids que apaguei para mim (W16) e quando apaguei a
 * conversa (W19, `undefined` se nunca), na mesma conversa.
 */
export type LiveMessages = {
  messages: Message[];
  hiddenIds: ReadonlySet<string>;
  clearedAt: number | undefined;
};

type ClearedPage = { messages: Message[]; clearedAt: number | undefined };

/**
 * Últimas mensagens entre o usuário logado e `partnerUid`, em tempo real, com
 * as que apaguei para mim. Só fica pronto quando tudo chega: uma mensagem
 * escondida ou apagada nunca aparece por um instante. Se `clearedAt` muda com
 * o chat aberto, a consulta é refeita (BR-MSG-005). Os listeners fecham juntos.
 */
export function useMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<LiveMessages>>(
      (onData, onError) =>
        combineSubscriptions<ClearedPage, ReadonlySet<string>>(
          (onPage, onPageError) =>
            switchSubscription<number | undefined, Message[]>(
              (onClearedAt, onClearedAtError) =>
                subscribeClearedAt(
                  uid,
                  partnerUid,
                  onClearedAt,
                  onClearedAtError,
                ),
              clearedAt => (onMessages, onMessagesError) =>
                subscribeMessages(
                  uid,
                  partnerUid,
                  clearedAt,
                  onMessages,
                  onMessagesError,
                ),
              (clearedAt, messages) => onPage({ messages, clearedAt }),
              onPageError,
            ),
          (onHidden, onHiddenError) =>
            subscribeHiddenMessages(uid, partnerUid, onHidden, onHiddenError),
          (page, hiddenIds) => onData({ ...page, hiddenIds }),
          onError,
        ),
      [uid, partnerUid],
    ),
  );
}
