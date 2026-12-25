import { useCallback, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { CLEAR_CONVERSATION_LABEL } from '../lib/clear-conversation';

/**
 * "Mais opções" do chat do grupo (screens.md §25.2): no STEP-GRP-03, só
 * "Apagar conversa". Sem `onClear` (resumo ainda não lido), o menu fica vazio.
 */
export function useGroupChatMenu(groupName: string, onClear?: () => void) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const items: ActionSheetItem[] =
    onClear === undefined
      ? []
      : [
          {
            label: CLEAR_CONVERSATION_LABEL,
            icon: 'trash-outline',
            isDestructive: true,
            onPress: onClear,
          },
        ];

  return {
    open,
    sheet: {
      isVisible: isOpen,
      title: groupName,
      items,
      onClose: () => setIsOpen(false),
    },
  };
}
