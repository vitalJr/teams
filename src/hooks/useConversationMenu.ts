import { useCallback, useState } from 'react';
import type { ActionSheetItem, IconName } from '../components/ui';
import type { DirectConversation } from '../modules/chat/chat.schema';
import { useConversationArchive } from './useConversationArchive';

/** `main`: lista de Conversas ("Arquivar"); `archived`: tela Arquivadas ("Desarquivar"). */
export type ConversationListKind = 'main' | 'archived';

type MenuAction = { label: string; icon: IconName };

/** O item do menu de cada lista ("Apagar conversa" chega no STEP-MSG-05). */
export const CONVERSATION_MENU_ACTION: Record<
  ConversationListKind,
  MenuAction
> = {
  main: { label: 'Arquivar', icon: 'archive-outline' },
  archived: { label: 'Desarquivar', icon: 'arrow-undo-outline' },
};

/**
 * Menu ao segurar uma conversa (screens.md §24.5, D42): `open` para o toque
 * longo, `actionsFor` para o leitor de tela e as props do `ActionSheet`.
 */
export function useConversationMenu(kind: ConversationListKind) {
  const { archive, unarchive } = useConversationArchive();
  // A conversa fica guardada enquanto a folha some (o fade usa os itens).
  const [target, setTarget] = useState<DirectConversation | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const menuAction = CONVERSATION_MENU_ACTION[kind];

  const run = useCallback(
    (conversation: DirectConversation) =>
      kind === 'main' ? archive(conversation) : unarchive(conversation),
    [kind, archive, unarchive],
  );

  const open = useCallback((conversation: DirectConversation) => {
    setTarget(conversation);
    setIsOpen(true);
  }, []);

  const actionsFor = useCallback(
    (conversation: DirectConversation) => [
      { label: menuAction.label, onActivate: () => run(conversation) },
    ],
    [menuAction.label, run],
  );

  const items: ActionSheetItem[] =
    target === null ? [] : [{ ...menuAction, onPress: () => run(target) }];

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
