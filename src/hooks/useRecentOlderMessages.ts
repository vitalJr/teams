import { useEffect, useMemo } from 'react';
import { isDeletedForAll, messageIdsToWatch } from '../lib/message-delete';
import type { Message } from '../modules/chat/chat.schema';
import {
  forgetDeletedImage,
  subscribeChatMessage,
} from '../modules/chat/chat.service';
import { useServerNow } from './useConnection';
import { useNow } from './useNow';

/** O conjunto muda quando uma mensagem passa dos 60 min: confere a cada minuto. */
const WATCH_REFRESH_MS = 60_000;

/**
 * A14 (write-sets W15): escuta por id as mensagens carregadas fora da página
 * em tempo real com menos de 60 min (e as apagadas, até o chat fechar), para
 * a edição, a exclusão para todos e a recusa dela chegarem a elas; fecha as
 * outras quando passam de 60 min. Uma leitura negada (janela do grupo mudou) é ignorada, sem aviso.
 */
export function useRecentOlderMessages({
  chatId,
  older,
  liveMessages,
  onUpdate,
}: {
  chatId: string;
  older: readonly Message[];
  liveMessages: readonly Message[];
  /** A versão nova da mensagem (memoizada por quem chama). */
  onUpdate: (message: Message) => void;
}) {
  const serverNow = useServerNow();
  useNow(WATCH_REFRESH_MS);
  const liveIds = useMemo(
    () => new Set(liveMessages.map(message => message.id)),
    [liveMessages],
  );
  // Uma chave de texto: o efeito só refaz os listeners quando o conjunto muda.
  const watchedKey = messageIdsToWatch(older, liveIds, serverNow()).join(' ');

  useEffect(() => {
    if (watchedKey === '') {
      return undefined;
    }
    const unsubscribes = watchedKey
      .split(' ')
      .map(messageId =>
        subscribeChatMessage(chatId, messageId, onUpdate, () => undefined),
      );
    return () => unsubscribes.forEach(unsubscribe => unsubscribe());
  }, [chatId, watchedKey, onUpdate]);
}

/**
 * Imagem apagada para todos (minha ou de outro): sai da memória da sessão e,
 * se estava aberta em tela cheia, o visualizador fecha (BR-ATT-010, S-MSG-4).
 */
export function useForgetDeletedImages(
  chatId: string,
  messages: readonly Message[],
) {
  useEffect(() => {
    for (const message of messages) {
      if (message.type === 'image' && isDeletedForAll(message)) {
        forgetDeletedImage(chatId, message.id);
      }
    }
  }, [chatId, messages]);
}
