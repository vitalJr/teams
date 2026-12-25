import { useCallback, useState } from 'react';
import type { ActionSheetItem, IconName } from '../components/ui';
import { CLEAR_CONVERSATION_LABEL } from '../lib/clear-conversation';
import { useClearConversation } from './useClearConversation';
import { useConversationArchive } from './useConversationArchive';

/** O que o menu usa de uma conversa da lista (1:1 ou grupo; `id` = id da conversa). */
type MenuConversation = {
  id: string;
  name: string;
  updatedAt: number;
  archivedAt?: number;
};

/** `main`: lista de Conversas ("Arquivar"); `archived`: tela Arquivadas ("Desarquivar"). */
export type ConversationListKind = 'main' | 'archived';

type MenuAction = { label: string; icon: IconName };

/** O primeiro item do menu de cada lista; o último é sempre "Apagar conversa". */
export const CONVERSATION_MENU_ACTION: Record<
  ConversationListKind,
  MenuAction
> = {
  main: { label: 'Arquivar', icon: 'archive-outline' },
  archived: { label: 'Desarquivar', icon: 'arrow-undo-outline' },
};

const CLEAR_ACTION: MenuAction = {
  label: CLEAR_CONVERSATION_LABEL,
  icon: 'trash-outline',
};

/**
 * Menu ao segurar uma conversa (screens.md §24.5, D42): `open` para o toque
 * longo, `actionsFor` para o leitor de tela e as props do `ActionSheet`.
 */
export function useConversationMenu(kind: ConversationListKind) {
  const { archive, unarchive } = useConversationArchive();
  const { confirmClear } = useClearConversation();
  // A conversa fica guardada enquanto a folha some (o fade usa os itens).
  const [target, setTarget] = useState<MenuConversation | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const menuAction = CONVERSATION_MENU_ACTION[kind];

  const run = useCallback(
    (conversation: MenuConversation) =>
      kind === 'main' ? archive(conversation) : unarchive(conversation),
    [kind, archive, unarchive],
  );

  const open = useCallback((conversation: MenuConversation) => {
    setTarget(conversation);
    setIsOpen(true);
  }, []);

  const clear = useCallback(
    (conversation: MenuConversation) => confirmClear(conversation.id),
    [confirmClear],
  );

  const actionsFor = useCallback(
    (conversation: MenuConversation) => [
      { label: menuAction.label, onActivate: () => run(conversation) },
      { label: CLEAR_ACTION.label, onActivate: () => clear(conversation) },
    ],
    [menuAction.label, run, clear],
  );

  const items: ActionSheetItem[] =
    target === null
      ? []
      : [
          { ...menuAction, onPress: () => run(target) },
          {
            ...CLEAR_ACTION,
            isDestructive: true,
            onPress: () => clear(target),
          },
        ];

  return {
    open,
    actionsFor,
    sheet: {
      isVisible: isOpen,
      title: target?.name,
      items,
      onClose: () => setIsOpen(false),
    },
  };
}
