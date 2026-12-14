import { useCallback, useEffect, useRef } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import { TimeoutError } from '../lib/timeout';
import { removeContact } from '../modules/contacts/contacts.service';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

type RemovableContact = { id: string; name: string };

/**
 * "Remover contato" (FR-CON-001), com a confirmação "Remover {nome} dos
 * contatos?". Sem conexão na hora de confirmar, avisa e não grava nada: o SDK
 * aplicaria a remoção no aparelho e a enviaria depois (§9 "Sem internet").
 */
export function useRemoveContact() {
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque em "Remover", não o de quando o Alert abriu.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const remove = useCallback(
    async ({ id, name }: RemovableContact) => {
      if (!isConnectedNow.current) {
        showSnackbar({ message: OFFLINE_MESSAGE });
        return;
      }
      try {
        await removeContact(id);
        showSnackbar({ message: `${name} foi removido dos contatos.` });
      } catch (error) {
        // A conexão caiu no meio: o SDK já aplicou a remoção no aparelho e a
        // envia quando a conexão voltar.
        showSnackbar({
          message:
            error instanceof TimeoutError
              ? `${name} foi removido dos contatos. A mudança será enviada quando a conexão voltar.`
              : toUserMessage(error),
        });
      }
    },
    [showSnackbar],
  );

  return useCallback(
    (contact: RemovableContact) =>
      confirmDestructive({
        title: `Remover ${contact.name} dos contatos?`,
        confirmLabel: 'Remover',
        onConfirm: () => {
          remove(contact).catch(error => console.error(error));
        },
      }),
    [remove],
  );
}
