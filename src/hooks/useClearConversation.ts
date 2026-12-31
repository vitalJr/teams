import { useCallback, useEffect, useRef } from 'react';
import {
  CLEAR_CONVERSATION_CONFIRM,
  CLEAR_CONVERSATION_FAILED_MESSAGE,
  clearConversationIfConnected,
  CONVERSATION_CLEARED_MESSAGE,
} from '../lib/clear-conversation';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { clearChat } from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar, type ShowSnackbarOptions } from './useSnackbar';

/**
 * "Apagar conversa" (FR-MSG-006, W19), com a confirmação de screens.md §24.6.
 * Exige conexão no toque (S-MSG-3). A conversa some da lista assim que a
 * gravação sai (o SDK a aplica no aparelho); `onStarted` vem nessa hora (ex.:
 * o chat volta para a lista).
 */
export function useClearConversation() {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque em "Apagar" no Alert.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const clear = useCallback(
    async (
      chatId: string,
      snackbarOptions: Pick<ShowSnackbarOptions, 'isAboveTabBar'>,
      onStarted?: () => void,
      wasArchived = false,
    ) => {
      const showFailure = () =>
        showSnackbar({
          ...snackbarOptions,
          message: CLEAR_CONVERSATION_FAILED_MESSAGE,
        });
      const result = await clearConversationIfConnected({
        isConnected: isConnectedNow.current,
        clear: () => clearChat(uid, chatId, wasArchived),
        onStarted: () => onStarted?.(),
        onLateFailure: showFailure,
      });
      if (result === 'saved') {
        showSnackbar({
          ...snackbarOptions,
          message: CONVERSATION_CLEARED_MESSAGE,
        });
      } else if (result === 'failed') {
        showFailure();
      } else {
        showSnackbar({
          ...snackbarOptions,
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      }
    },
    [uid, showSnackbar],
  );

  /**
   * `isAboveTabBar`: quem apaga do chat volta para as abas junto com o aviso.
   */
  const confirmClear = useCallback(
    (
      chatId: string,
      options: {
        isAboveTabBar?: boolean;
        onStarted?: () => void;
        /** O resumo tem `archivedAt`: a gravação tira também `pinnedAt`. */
        wasArchived?: boolean;
      } = {},
    ) =>
      confirmDestructive({
        ...CLEAR_CONVERSATION_CONFIRM,
        onConfirm: () =>
          clear(
            chatId,
            { isAboveTabBar: options.isAboveTabBar },
            options.onStarted,
            options.wasArchived,
          ),
      }),
    [clear],
  );

  return { confirmClear };
}
