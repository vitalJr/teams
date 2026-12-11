import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { toUserMessage } from '../lib/errors';
import { chatIdFor } from '../lib/keys';
import type { OutgoingMessage } from '../modules/chat/chat.schema';
import {
  getOutboxState,
  sendMessage,
  subscribeOutbox,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';

function useOutboxState() {
  return useSyncExternalStore(subscribeOutbox, getOutboxState);
}

/** Minhas mensagens desta conversa ainda sem confirmação do servidor, na ordem de envio. */
export function usePendingMessages(
  partnerUid: string,
): readonly OutgoingMessage[] {
  const { uid } = useCurrentUser();
  const chatId = chatIdFor(uid, partnerUid);
  const { pending } = useOutboxState();
  return useMemo(
    () =>
      pending.filter(
        message => message.chatId === chatId && message.senderUid === uid,
      ),
    [pending, chatId, uid],
  );
}

/**
 * Envio otimista: `send` põe a mensagem na fila na hora e devolve `false` só
 * se o texto for inválido. `error` é a mensagem pronta para exibir, do texto
 * inválido ou de um envio desta conversa recusado pelo servidor.
 */
export function useSendMessage(partnerUid: string) {
  const { uid } = useCurrentUser();
  const chatId = chatIdFor(uid, partnerUid);
  const { lastFailure } = useOutboxState();
  const [inputError, setInputError] = useState<string | null>(null);

  const send = useCallback(
    (text: string): boolean => {
      try {
        sendMessage(partnerUid, text);
        setInputError(null);
        return true;
      } catch (error) {
        setInputError(toUserMessage(error));
        return false;
      }
    },
    [partnerUid],
  );

  const failureMessage = useMemo(
    () =>
      lastFailure?.item.chatId === chatId
        ? toUserMessage(lastFailure.error)
        : null,
    [lastFailure, chatId],
  );

  return { send, error: inputError ?? failureMessage };
}
