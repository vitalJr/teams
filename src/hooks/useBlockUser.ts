import { useCallback, useEffect, useRef } from 'react';
import { confirmDestructive } from '../lib/confirm';
import {
  blockUser,
  type BlockTarget,
} from '../modules/contacts/contacts.service';
import { isInBlockedList, useBlockedUsers } from './useBlockedUsers';
import { useContactChange } from './useContactChange';

/** Snackbar de sucesso, sem gênero para servir a qualquer nome (D27). */
export const blockedMessage = (name: string) => `Você bloqueou ${name}.`;

/**
 * "Bloquear" (FR-CON-002) a partir de Contatos, do chat ou de um pedido
 * recebido, com a mesma confirmação nos três (screens.md §21.2). Quem já está
 * bloqueado não é gravado de novo e recebe o mesmo retorno (BR-CON-005).
 * `isBlocking(id)` deixa o item do pedido ocupado durante a gravação.
 * `displayName` (padrão: `target.name`) é o nome mostrado na confirmação e no
 * Snackbar; `target` leva a cópia guardada, que pode ter `name` vazio.
 * `onDone` (perfil por pedido) roda quando o bloqueio vale no aparelho
 * (sucesso ou tempo esgotado) e volta para Pedidos (screens.md §12.11.4).
 */
export function useBlockUser() {
  const { run, isPending } = useContactChange();
  const blockedUsers = useBlockedUsers();
  // A lista na hora do toque em "Bloquear", não a de quando o Alert abriu.
  const blockedUsersNow = useRef(blockedUsers);
  useEffect(() => {
    blockedUsersNow.current = blockedUsers;
  }, [blockedUsers]);

  const confirmBlock = useCallback(
    (
      target: BlockTarget,
      displayName: string = target.name,
      { onDone }: { onDone?: () => void } = {},
    ) =>
      confirmDestructive({
        title: `Bloquear ${displayName}?`,
        message:
          'Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada.',
        confirmLabel: 'Bloquear',
        onConfirm: () => {
          const isAlreadyBlocked = isInBlockedList(
            blockedUsersNow.current,
            target.id,
          );
          run(
            target.id,
            blockedMessage(displayName),
            async () => {
              if (!isAlreadyBlocked) {
                await blockUser(target);
              }
            },
            { isAboveTabBar: onDone !== undefined },
          )
            .then(isApplied => {
              if (isApplied) {
                onDone?.();
              }
            })
            .catch(error => console.error(error));
        },
      }),
    [run],
  );

  return { confirmBlock, isBlocking: isPending };
}
