import { useCallback, useState } from 'react';
import { useBlockUser } from './useBlockUser';
import { useChatBlockCopy } from './useChatBlockCopy';
import { useRemoveContact } from './useRemoveContact';

type ChatMenuOptions = {
  /** "Remover contato": só enquanto a conversa aceita mensagens. */
  canRemove: boolean;
  /** "Bloquear": em qualquer conversa 1:1, se eu ainda não bloqueei (Q-CON-4 = A). */
  canBlock: boolean;
  /** "Ver perfil": sempre presente, então o menu nunca fica vazio (screens.md §12.1). */
  onViewProfile: () => void;
  /** "Fixar" / "Desafixar": só com a lista carregada e não arquivada (W51). */
  onTogglePin?: () => void;
  isPinned?: boolean;
  /** "Silenciar" / "Reativar avisos": só quando o meu resumo existe (W50). */
  onToggleMute?: () => void;
  isMuted?: boolean;
  /** "Apagar conversa" (screens.md §24.6): só quando o meu resumo existe (W19). */
  onClearConversation?: () => void;
};

/**
 * Estado do menu "Mais opções" do chat 1:1 (screens.md §8, §12.1 e §21.1):
 * `open` para o botão do cabeçalho e as props do `ContactActionsSheet`.
 */
export function useChatContactMenu(
  contact: { id: string; name: string },
  {
    canRemove,
    canBlock,
    onViewProfile,
    onTogglePin,
    isPinned,
    onToggleMute,
    isMuted,
    onClearConversation,
  }: ChatMenuOptions,
) {
  const removeContact = useRemoveContact();
  const { confirmBlock } = useBlockUser();
  const blockCopy = useChatBlockCopy(contact.id);
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);

  return {
    open,
    sheet: {
      contactName: isOpen ? contact.name : null,
      onViewProfile,
      onTogglePin,
      isPinned,
      onToggleMute,
      isMuted,
      onRemove: canRemove ? () => removeContact(contact) : undefined,
      // O nome do cabeçalho aparece na confirmação; a cópia guardada vem do
      // resumo ou do contato (W9).
      onBlock: canBlock
        ? () => confirmBlock({ id: contact.id, ...blockCopy }, contact.name)
        : undefined,
      onClearConversation,
      onClose: () => setIsOpen(false),
    },
  };
}
