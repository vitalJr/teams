import { useCallback, useEffect, useState } from 'react';
import { useBlockUser } from './useBlockUser';
import { useChatBlockCopy } from './useChatBlockCopy';
import { useRemoveContact } from './useRemoveContact';

type ChatMenuOptions = {
  /** "Remover contato": só enquanto a conversa aceita mensagens. */
  canRemove: boolean;
  /** "Bloquear": em qualquer conversa 1:1, se eu ainda não bloqueei (Q-CON-4 = A). */
  canBlock: boolean;
};

/**
 * Estado do menu "Mais opções" do chat 1:1 (screens.md §8 e §21.1): `open`
 * para o botão do cabeçalho, `hasOptions` para mostrá-lo e as props do
 * `ContactActionsSheet`. Sem opções, o botão some e a folha fecha.
 */
export function useChatContactMenu(
  contact: { id: string; name: string },
  { canRemove, canBlock }: ChatMenuOptions,
) {
  const removeContact = useRemoveContact();
  const { confirmBlock } = useBlockUser();
  const blockCopy = useChatBlockCopy(contact.id);
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const hasOptions = canRemove || canBlock;

  // Sem opções (ex.: bloqueado em outro aparelho), a folha fecha de vez: não
  // reabre sozinha se uma opção voltar.
  useEffect(() => {
    if (!hasOptions) {
      setIsOpen(false);
    }
  }, [hasOptions]);

  return {
    open,
    hasOptions,
    sheet: {
      contactName: isOpen ? contact.name : null,
      onRemove: canRemove ? () => removeContact(contact) : undefined,
      // O nome do cabeçalho aparece na confirmação; a cópia guardada vem do
      // resumo ou do contato (W9).
      onBlock: canBlock
        ? () => confirmBlock({ id: contact.id, ...blockCopy }, contact.name)
        : undefined,
      onClose: () => setIsOpen(false),
    },
  };
}
