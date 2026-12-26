import { useCallback, useEffect, useRef } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { writeIfConnected } from '../lib/connected-write';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  LEAVE_GROUP_FAILED_MESSAGE,
  LEFT_GROUP_DONE_MESSAGE,
  leaveConfirmation,
  leaveOutcome,
  type MemberRecord,
} from '../lib/group-info';
import { leaveGroup } from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** Tempo máximo para confirmar a saída. */
export const LEAVE_GROUP_TIMEOUT_MS = 10000;

/**
 * "Sair do grupo" (FR-GRP-003, screens.md §26.6): o `Alert` diz o que vai
 * acontecer, calculado com os membros de agora (P-GRP-D6 = A). Exige conexão
 * no toque. `onLeft` vem quando a saída é confirmada (ex.: fechar Dados do grupo).
 */
export function useLeaveGroup({
  groupId,
  groupName,
  members,
  nameOf,
  onLeft,
}: {
  groupId: string;
  groupName: string;
  /** Entradas de `chatMembers` (membro ativo); `undefined` enquanto carregam. */
  members: readonly MemberRecord[] | undefined;
  nameOf: (memberUid: string) => string;
  onLeft?: () => void;
}) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const leave = useCallback(async () => {
    const result = await writeIfConnected({
      isConnected: isConnectedNow.current,
      write: () => leaveGroup(uid, groupId),
      timeoutMs: LEAVE_GROUP_TIMEOUT_MS,
      onSettled: () => undefined,
    });
    if (result === 'saved') {
      onLeft?.();
      showSnackbar({ message: LEFT_GROUP_DONE_MESSAGE });
    } else if (result === 'offline') {
      showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
    } else {
      showSnackbar({ message: LEAVE_GROUP_FAILED_MESSAGE });
    }
  }, [uid, groupId, onLeft, showSnackbar]);

  const canLeave = members !== undefined;
  const confirmLeave = useCallback(() => {
    if (members === undefined) {
      return;
    }
    const { title, message } = leaveConfirmation(
      groupName,
      leaveOutcome(members, uid),
      nameOf,
    );
    confirmDestructive({
      title,
      message,
      confirmLabel: 'Sair',
      onConfirm: leave,
    });
  }, [members, uid, groupName, nameOf, leave]);

  return { canLeave, confirmLeave };
}
