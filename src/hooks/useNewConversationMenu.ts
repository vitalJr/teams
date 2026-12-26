import { useNavigation } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';

export const NEW_CONVERSATION_LABEL = 'Nova conversa';
export const NEW_CONVERSATION_HINT = 'Abre as opções de nova conversa.';

/** Itens da folha "Nova conversa" (screens.md §26.1, D48). */
export function newConversationItems(actions: {
  onNewGroup: () => void;
  onAddContact: () => void;
}): ActionSheetItem[] {
  return [
    {
      label: 'Novo grupo',
      icon: 'people-outline',
      onPress: actions.onNewGroup,
    },
    {
      label: 'Adicionar contato',
      icon: 'person-add-outline',
      onPress: actions.onAddContact,
    },
  ];
}

/** Botão "Nova conversa" do cabeçalho de Conversas e a folha que ele abre. */
export function useNewConversationMenu() {
  const navigation = useNavigation();
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);

  return {
    open,
    sheet: {
      isVisible: isOpen,
      items: newConversationItems({
        onNewGroup: () => navigation.navigate('NewGroup'),
        onAddContact: () => navigation.navigate('AddContact'),
      }),
      onClose: () => setIsOpen(false),
    },
  };
}
