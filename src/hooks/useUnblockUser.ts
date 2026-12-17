import { useCallback } from 'react';
import { confirmAction } from '../lib/confirm';
import type { BlockedUser } from '../modules/contacts/contacts.schema';
import {
  blockedUserDisplayName,
  unblockUser,
} from '../modules/contacts/contacts.service';
import { useContactChange } from './useContactChange';

/**
 * "Desbloquear" em Usuários bloqueados (FR-CON-003, screens.md §21.6). A
 * confirmação não é destrutiva: desbloquear não apaga nada (D28).
 */
export function useUnblockUser() {
  const { run, isPending } = useContactChange();

  const confirmUnblock = useCallback(
    (blockedUser: BlockedUser) => {
      const name = blockedUserDisplayName(blockedUser);
      confirmAction({
        title: `Desbloquear ${name}?`,
        message:
          'Esta pessoa não volta para seus contatos. Para conversar, envie um novo pedido.',
        confirmLabel: 'Desbloquear',
        onConfirm: () => {
          run(blockedUser.id, `Você desbloqueou ${name}.`, () =>
            unblockUser(blockedUser.id),
          ).catch(error => console.error(error));
        },
      });
    },
    [run],
  );

  return { confirmUnblock, isUnblocking: isPending };
}
