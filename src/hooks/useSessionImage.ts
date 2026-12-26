import { useCallback, useSyncExternalStore } from 'react';
import {
  forgetBrokenImage,
  getSessionImage,
  isSessionImageDeleted,
  subscribeSessionImages,
} from '../modules/chat/chat.service';

/** Estado da imagem completa de uma mensagem nesta sessão (BR-ATT-010). */
export function useSessionImage(chatId: string, messageId: string) {
  return useSyncExternalStore(
    subscribeSessionImages,
    useCallback(() => getSessionImage(chatId, messageId), [chatId, messageId]),
  );
}

/** A mensagem da imagem foi apagada para todos nesta sessão (S-MSG-4). */
export function useIsSessionImageDeleted(chatId: string, messageId: string) {
  return useSyncExternalStore(
    subscribeSessionImages,
    useCallback(
      () => isSessionImageDeleted(chatId, messageId),
      [chatId, messageId],
    ),
  );
}

/**
 * Imagem completa de uma mensagem nesta sessão: o estado e a imagem, se já
 * baixada. `markBroken` é para a imagem que não pôde ser exibida: sai da
 * memória e o balão volta a "erro".
 */
export function useMessageImage(chatId: string, messageId: string) {
  const sessionImage = useSessionImage(chatId, messageId);
  const markBroken = useCallback(
    () => forgetBrokenImage(chatId, messageId),
    [chatId, messageId],
  );
  return {
    status: sessionImage?.status,
    uri: sessionImage?.status === 'loaded' ? sessionImage.uri : undefined,
    markBroken,
  };
}
