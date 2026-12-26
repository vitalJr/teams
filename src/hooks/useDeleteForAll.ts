import { useCallback, useEffect, useRef } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  DELETE_FOR_ALL_FAILED_MESSAGE,
  deleteForAllRefusal,
  isWithinDeleteForAllWindow,
} from '../lib/message-delete';
import { EDIT_EXPIRED_MESSAGE } from '../lib/message-edit';
import { writeDeleteForAll } from '../modules/chat/delete-message';
import { saveEditIfConnected } from '../modules/chat/edit-message';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** O que a gravação precisa da mensagem escolhida. */
export type DeleteForAllTarget = {
  id: string;
  senderUid: string;
  type: string;
  createdAt: number;
};

/**
 * "Apagar para todos" já confirmado (FR-MSG-003, screens.md §30.2). O prazo é
 * conferido de novo no toque; sem conexão nada é gravado (S-MSG-3). Com
 * conexão o balão vira "Mensagem apagada" na hora (cache do SDK); se a
 * conexão cair, aos 10 s "Sem conexão com a internet." e, se o servidor
 * recusar depois, o SDK devolve o conteúdo e o aviso diz o porquê (P-MSG-D3 = A).
 * `summaryLastMessageId`: a última do meu resumo; só ela reescreve as prévias.
 */
export function useDeleteForAll(
  chatId: string,
  summaryLastMessageId: string | null | undefined,
  recipients: readonly string[],
) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const serverNow = useServerNow();
  const isConnected = useIsConnected();
  // O estado na hora do toque no Alert.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  return useCallback(
    async (message: DeleteForAllTarget) => {
      const showExpired = () =>
        showSnackbar({ message: EDIT_EXPIRED_MESSAGE, icon: 'time-outline' });
      if (!isWithinDeleteForAllWindow(message.createdAt, serverNow())) {
        showExpired();
        return;
      }
      const showRefusal = () => {
        if (deleteForAllRefusal(message.createdAt, serverNow()) === 'expired') {
          showExpired();
        } else {
          showSnackbar({ message: DELETE_FOR_ALL_FAILED_MESSAGE });
        }
      };
      // O mesmo fluxo da edição: conexão no toque, 10 s e recusa tardia.
      const result = await saveEditIfConnected({
        isConnected: isConnectedNow.current,
        onLateFailure: showRefusal,
        save: () =>
          writeDeleteForAll({
            uid,
            chatId,
            message,
            // Resumo ainda não lido: pode ser a última; uma recusa relê e corrige.
            isLast:
              summaryLastMessageId === undefined ||
              summaryLastMessageId === message.id,
            recipients,
            serverNow,
          }),
      });
      if (result === 'offline' || result === 'timeout') {
        showSnackbar({
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      } else if (result === 'failed') {
        showRefusal();
      }
    },
    [uid, chatId, summaryLastMessageId, recipients, serverNow, showSnackbar],
  );
}
