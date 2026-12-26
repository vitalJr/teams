import { useCallback, useEffect, useRef, useState } from 'react';
import { writeIfConnected } from '../lib/connected-write';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { CREATE_GROUP_FAILED_MESSAGE } from '../lib/new-group';
import { createGroup } from '../modules/groups/group.service';
import type { NewGroupMember } from '../modules/groups/group.writes';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** Tempo máximo para confirmar a criação (screens.md §26.3). */
export const CREATE_GROUP_TIMEOUT_MS = 10000;

/**
 * "Criar grupo" (W20). Sem conexão no toque, nada é gravado e a tela fica
 * como está (Q-GRP-5 = A). Se passar de 10 s, mostra o erro; a gravação
 * continua na fila e, se for aplicada depois, `onCreated` abre o chat mesmo
 * assim (o id é o mesmo: tocar de novo não cria um segundo grupo).
 */
export function useCreateGroup(
  groupId: string,
  onCreated: (name: string) => void,
) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  const isMounted = useRef(true);
  // Guarda síncrona: dois toques no mesmo quadro não gravam duas vezes.
  const isCreatingNow = useRef(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const create = useCallback(
    async (name: string, members: readonly NewGroupMember[]) => {
      if (isCreatingNow.current) {
        return;
      }
      isCreatingNow.current = true;
      setIsCreating(true);
      setError(null);
      let hasTimedOut = false;
      const result = await writeIfConnected({
        isConnected: isConnectedNow.current,
        write: () => createGroup({ myUid: uid, groupId, name, members }),
        timeoutMs: CREATE_GROUP_TIMEOUT_MS,
        onSettled: isSaved => {
          if (isSaved && hasTimedOut && isMounted.current) {
            onCreated(name);
          }
        },
      });
      isCreatingNow.current = false;
      if (!isMounted.current) {
        return;
      }
      setIsCreating(false);
      if (result === 'saved') {
        onCreated(name);
      } else if (result === 'offline') {
        showSnackbar({
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      } else {
        hasTimedOut = result === 'timeout';
        setError(CREATE_GROUP_FAILED_MESSAGE);
      }
    },
    [uid, groupId, onCreated, showSnackbar],
  );

  return { create, isCreating, error, clearError: () => setError(null) };
}
