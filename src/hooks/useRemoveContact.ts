import { useCallback } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { removeContact } from '../modules/contacts/contacts.service';
import { useContactChange } from './useContactChange';

type RemovableContact = { id: string; name: string };

/**
 * "Remover contato" (FR-CON-001), com a confirmação "Remover {nome} dos
 * contatos?". Sem conexão na hora de confirmar, avisa e não grava nada.
 */
export function useRemoveContact() {
  const { run } = useContactChange();

  return useCallback(
    (contact: RemovableContact) =>
      confirmDestructive({
        title: `Remover ${contact.name} dos contatos?`,
        confirmLabel: 'Remover',
        onConfirm: () => {
          run(contact.id, `${contact.name} foi removido dos contatos.`, () =>
            removeContact(contact.id),
          ).catch(error => console.error(error));
        },
      }),
    [run],
  );
}
