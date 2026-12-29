import { useCallback, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { sendScrapWithChecks } from '../modules/social/scrap-send-flow';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';
import { useSnackbar } from './useSnackbar';

/**
 * "Enviar" de um recado no perfil de `ownerUid` (FR-SOC-003). Erros vão para
 * o Snackbar e o texto fica no campo (design social §5, SOC-02). Devolve
 * `true` quando gravou, para a tela limpar o campo.
 */
export function useSendScrap(ownerUid: string) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const serverNow = useServerNow();
  const showSnackbar = useSnackbar();
  const [isSending, setIsSending] = useState(false);

  const send = useCallback(
    async (text: string): Promise<boolean> => {
      setIsSending(true);
      const result = await sendScrapWithChecks({
        isConnected,
        serverNow,
        authorUid: uid,
        ownerUid,
        text,
      });
      setIsSending(false);
      if (result.status === 'failed') {
        showSnackbar({
          message: result.message,
          icon:
            result.message === OFFLINE_MESSAGE
              ? 'cloud-offline-outline'
              : undefined,
        });
        return false;
      }
      return true;
    },
    [isConnected, serverNow, uid, ownerUid, showSnackbar],
  );

  return { send, isSending };
}
