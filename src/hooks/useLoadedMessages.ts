import { useSyncExternalStore } from 'react';
import {
  getLoadedMessagesSnapshot,
  subscribeLoadedMessages,
} from '../modules/chat/chat.service';

/**
 * Mensagens que o chat já mostrou nesta sessão, para a busca de Conversas
 * (FR-SRC-004). Muda só quando o conteúdo guardado muda.
 */
export function useLoadedMessages() {
  return useSyncExternalStore(
    subscribeLoadedMessages,
    getLoadedMessagesSnapshot,
  );
}
