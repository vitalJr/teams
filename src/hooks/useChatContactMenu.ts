import { useCallback, useState } from 'react';
import { useRemoveContact } from './useRemoveContact';

/**
 * Estado do menu "Mais opções" do chat 1:1 (screens.md §8): `open` para o
 * botão do cabeçalho e as props do `ContactActionsSheet`. Sem opções
 * (somente leitura), a folha fica fechada.
 */
export function useChatContactMenu(
  contact: { id: string; name: string },
  hasOptions: boolean,
) {
  const removeContact = useRemoveContact();
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);

  return {
    open,
    sheet: {
      contactName: isOpen && hasOptions ? contact.name : null,
      onRemove: () => removeContact(contact),
      onClose: () => setIsOpen(false),
    },
  };
}
