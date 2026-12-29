import { useCallback } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  SCRAP_DELETE_FAILED_MESSAGE,
  SCRAP_DELETED_MESSAGE,
  type Scrap,
} from '../lib/scraps';
import { deleteScrap } from '../modules/social/scraps.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

export const DELETE_SCRAP_TITLE = 'Apagar recado?';
export const DELETE_SCRAP_MESSAGE = 'Some para todos. Não é possível desfazer.';

/**
 * "Apagar recado" (FR-SOC-004, W34) com a confirmação destrutiva do design
 * social (§4). Sem conexão, avisa e não grava. `onDeleted` tira o recado da
 * lista na hora (as páginas antigas não são ao vivo).
 */
export function useDeleteScrap(
  ownerUid: string,
  onDeleted: (scrapId: string) => void,
) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();

  const remove = useCallback(
    async (scrap: Scrap) => {
      if (!isConnected) {
        showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
        return;
      }
      try {
        await deleteScrap({
          myUid: uid,
          ownerUid,
          authorUid: scrap.authorUid,
          scrapId: scrap.id,
        });
      } catch {
        showSnackbar({ message: SCRAP_DELETE_FAILED_MESSAGE });
        return;
      }
      onDeleted(scrap.id);
      showSnackbar({ message: SCRAP_DELETED_MESSAGE });
    },
    [isConnected, showSnackbar, uid, ownerUid, onDeleted],
  );

  return useCallback(
    (scrap: Scrap) =>
      confirmDestructive({
        title: DELETE_SCRAP_TITLE,
        message: DELETE_SCRAP_MESSAGE,
        confirmLabel: 'Apagar',
        onConfirm: () => {
          remove(scrap).catch(error => console.error(error));
        },
      }),
    [remove],
  );
}
