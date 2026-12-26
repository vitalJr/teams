import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { confirmAction, confirmDestructive } from '../lib/confirm';
import {
  adminNotice,
  MEMBER_REMOVED_MESSAGE,
  memberActions,
  promoteConfirmation,
  promotedMessage,
  promoteFailedMessage,
  removeConfirmation,
  REMOVE_MEMBER_FAILED_MESSAGE,
  type AdminActionOutcome,
  type MemberAction,
} from '../lib/group-admin';
import type { MemberRecord } from '../lib/group-info';
import {
  promoteGroupMember,
  removeGroupMember,
} from '../modules/groups/group-admin.service';
import { useCurrentUser } from './useAuth';
import { useGroupAdminWrite } from './useGroupAdminWrite';
import { useSnackbar } from './useSnackbar';

/** O membro tocado em Dados do grupo, com o nome exibido. */
export type MemberTarget = Pick<MemberRecord, 'id' | 'role' | 'leftAt'> & {
  name: string;
};

const ACTION_ITEMS: Record<
  MemberAction,
  Omit<ActionSheetItem, 'onPress'>
> = {
  profile: { label: 'Ver perfil', icon: 'person-outline' },
  promote: { label: 'Tornar administrador', icon: 'shield-checkmark-outline' },
  remove: {
    label: 'Remover do grupo',
    icon: 'person-remove-outline',
    isDestructive: true,
  },
};

/**
 * Folha do membro em Dados do grupo (screens.md §29.2–§29.3, FR-GRP-002,
 * FR-GRP-007): os itens permitidos, as confirmações, a gravação e o Snackbar.
 * Um toque na mesma linha durante a gravação é ignorado.
 */
export function useGroupMemberActions({
  groupId,
  isViewerAdmin,
  isContact,
  onOpenProfile,
}: {
  groupId: string;
  isViewerAdmin: boolean;
  isContact: (memberUid: string) => boolean;
  onOpenProfile: (member: MemberTarget) => void;
}) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const runAdminWrite = useGroupAdminWrite();
  const [sheetMember, setSheetMember] = useState<MemberTarget | null>(null);
  const busyUids = useRef(new Set<string>());
  // Perdi o papel com a folha aberta: ela fecha e não volta sozinha (§29.1).
  useEffect(() => {
    if (!isViewerAdmin) {
      setSheetMember(null);
    }
  }, [isViewerAdmin]);

  const runFor = useCallback(
    async (
      member: MemberTarget,
      kind: 'promote' | 'remove',
    ): Promise<void> => {
      if (busyUids.current.has(member.id)) {
        return;
      }
      busyUids.current.add(member.id);
      const texts =
        kind === 'promote'
          ? {
              success: () => promotedMessage(member.name),
              failure: promoteFailedMessage(member.name),
            }
          : {
              success: () => MEMBER_REMOVED_MESSAGE,
              failure: REMOVE_MEMBER_FAILED_MESSAGE,
            };
      const notify = (outcome: AdminActionOutcome) => {
        const notice = adminNotice(outcome, texts);
        if (notice !== null) {
          showSnackbar(notice);
        }
      };
      // Depois dos 10 s: "Sem conexão"; o resultado real vem quando a fila
      // termina, e a lista já se atualiza sozinha (listener dos membros).
      const outcome = await runAdminWrite(
        () =>
          kind === 'promote'
            ? promoteGroupMember(uid, groupId, member.id)
            : removeGroupMember(uid, groupId, member.id),
        notify,
      ).finally(() => busyUids.current.delete(member.id));
      notify(outcome);
    },
    [uid, groupId, runAdminWrite, showSnackbar],
  );

  const handlers = useCallback(
    (member: MemberTarget): Record<MemberAction, () => void> => ({
      profile: () => onOpenProfile(member),
      promote: () =>
        confirmAction({
          ...promoteConfirmation(member.name),
          confirmLabel: 'Tornar administrador',
          onConfirm: () => {
            runFor(member, 'promote').catch(error => console.error(error));
          },
        }),
      remove: () =>
        confirmDestructive({
          ...removeConfirmation(member.name),
          confirmLabel: 'Remover',
          onConfirm: () => {
            runFor(member, 'remove').catch(error => console.error(error));
          },
        }),
    }),
    [onOpenProfile, runFor],
  );

  /** Os itens permitidos para o membro (folha e ações do leitor de tela). */
  const itemsFor = useCallback(
    (member: MemberTarget): ActionSheetItem[] => {
      const onPressOf = handlers(member);
      return memberActions({
        isViewerAdmin,
        isContact: isContact(member.id),
        member,
      }).map(action => ({
        ...ACTION_ITEMS[action],
        onPress: onPressOf[action],
      }));
    },
    [handlers, isViewerAdmin, isContact],
  );

  return {
    sheetMember,
    openSheet: setSheetMember,
    closeSheet: () => setSheetMember(null),
    itemsFor,
  };
}
