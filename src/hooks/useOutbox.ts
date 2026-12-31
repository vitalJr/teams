import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import type { PendingDelivery } from '../lib/delivery-status';
import { toUserMessage } from '../lib/errors';
import { chatIdFor } from '../lib/keys';
import type { MessageMentions } from '../lib/mentions';
import type { OutboxEntry } from '../lib/outbox';
import type {
  OutgoingMessage,
  PreparedImage,
} from '../modules/chat/chat.schema';
import {
  discardMessage,
  getOutboxState,
  retryMessage,
  sendGroupImage,
  sendGroupMessage,
  sendImage,
  sendMessage,
  subscribeOutbox,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';

export type PendingMessage = {
  message: OutgoingMessage;
  delivery: PendingDelivery;
};

function useOutboxState() {
  return useSyncExternalStore(subscribeOutbox, getOutboxState);
}

/** Só a recusa definitiva mostra o motivo; as outras convidam a tentar de novo. */
function toPendingDelivery(
  entry: OutboxEntry<OutgoingMessage>,
): PendingDelivery {
  const isRejectedForGood = entry.status === 'failed' && !entry.canRetry;
  return {
    status: entry.status,
    failureReason: isRejectedForGood ? toUserMessage(entry.rejection) : null,
    canRetry: entry.canRetry,
    canDelete: entry.canDelete,
  };
}

/** Minhas mensagens desta conversa ainda sem confirmação do servidor, na ordem de envio. */
export function usePendingMessages(
  partnerUid: string,
): readonly PendingMessage[] {
  const { uid } = useCurrentUser();
  return usePendingChatMessages(chatIdFor(uid, partnerUid));
}

/** O mesmo de `usePendingMessages`, pelo id da conversa (também grupos). */
export function usePendingChatMessages(
  chatId: string,
): readonly PendingMessage[] {
  const { uid } = useCurrentUser();
  const { entries } = useOutboxState();
  return useMemo(
    () =>
      entries
        .filter(
          entry => entry.item.chatId === chatId && entry.item.senderUid === uid,
        )
        .map(entry => ({
          message: entry.item,
          delivery: toPendingDelivery(entry),
        })),
    [entries, chatId, uid],
  );
}

/** Estado de envio da minha mensagem `messageId`, ou `undefined` fora da fila (já confirmada). */
export function usePendingDelivery(
  messageId: string,
): PendingDelivery | undefined {
  const { entries } = useOutboxState();
  return useMemo(() => {
    const entry = entries.find(candidate => candidate.item.id === messageId);
    return entry === undefined ? undefined : toPendingDelivery(entry);
  }, [entries, messageId]);
}

/**
 * Envio otimista: `send` põe a mensagem na fila na hora e devolve `false` só
 * se o texto for inválido; `error` é o motivo, pronto para exibir. Falhas do
 * envio aparecem no balão (FR-DLV-003).
 */
export function useSendMessage(partnerUid: string) {
  return useSendText(
    useCallback((text: string) => sendMessage(partnerUid, text), [partnerUid]),
  );
}

/**
 * O mesmo de `useSendMessage`, num grupo (W12). `mentionsFor`: as menções do
 * texto do campo na hora do envio, escolhidas na lista (STEP-MEN-01).
 */
export function useSendGroupMessage(
  groupId: string,
  mentionsFor?: () => MessageMentions | null,
) {
  return useSendText(
    useCallback(
      (text: string) =>
        sendGroupMessage(groupId, text, mentionsFor?.() ?? null),
      [groupId, mentionsFor],
    ),
  );
}

function useSendText(enqueue: (text: string) => void) {
  const [error, setError] = useState<string | null>(null);

  const send = useCallback(
    (text: string): boolean => {
      try {
        enqueue(text);
        setError(null);
        return true;
      } catch (sendError) {
        setError(toUserMessage(sendError));
        return false;
      }
    },
    [enqueue],
  );

  return { send, error };
}

/** Envio de imagem para o contato (W13), para `useImageSend`. */
export function useSendImage(partnerUid: string) {
  return useCallback(
    (image: PreparedImage, caption: string) =>
      sendImage(partnerUid, image, caption),
    [partnerUid],
  );
}

/** Envio de imagem num grupo (W13 em grupo), para `useImageSend`. */
export function useSendGroupImage(groupId: string) {
  return useCallback(
    (image: PreparedImage, caption: string) =>
      sendGroupImage(groupId, image, caption),
    [groupId],
  );
}

type FailedSelection = { messageId: string; delivery: PendingDelivery };

/**
 * Menu da mensagem com falha (FR-DLV-003): qual está aberta e as ações. Se ela
 * for confirmada com o menu aberto, as ações não fazem nada.
 */
export function useFailedMessageMenu() {
  const [selected, setSelected] = useState<FailedSelection | null>(null);
  const open = useCallback(
    (messageId: string, delivery: PendingDelivery) =>
      setSelected({ messageId, delivery }),
    [],
  );
  const close = useCallback(() => setSelected(null), []);
  const retry = () => {
    if (selected !== null) {
      retryMessage(selected.messageId);
    }
  };
  const discard = () => {
    if (selected !== null) {
      discardMessage(selected.messageId);
    }
  };
  return { selected: selected?.delivery ?? null, open, close, retry, discard };
}
