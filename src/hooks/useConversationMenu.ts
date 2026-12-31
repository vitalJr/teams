import { useCallback, useState } from 'react';
import type { ActionSheetItem, IconName } from '../components/ui';
import { CLEAR_CONVERSATION_LABEL } from '../lib/clear-conversation';
import { isMuted, muteMenuAction } from '../lib/mute';
import { pinMenuAction } from '../lib/pin';
import { useClearConversation } from './useClearConversation';
import { useConversationArchive } from './useConversationArchive';
import { useConversationMute, usePendingMute } from './useConversationMute';
import { useConversationPin } from './useConversationPin';

/** O que o menu usa de uma conversa da lista (1:1 ou grupo; `id` = id da conversa). */
type MenuConversation = {
  id: string;
  name: string;
  updatedAt: number;
  archivedAt?: number;
  mutedAt?: number;
  pinnedAt?: number;
  /** Uma das fixadas do topo, como mostrada (BR-PIN-003). */
  isPinned?: boolean;
};

/** `main`: lista de Conversas ("Arquivar"); `archived`: tela Arquivadas ("Desarquivar"). */
export type ConversationListKind = 'main' | 'archived';

type MenuAction = { label: string; icon: IconName };
type MenuEntry = MenuAction & { isDestructive?: boolean; run: () => void };

/**
 * O item de arquivar de cada lista, depois de "Fixar" (só na principal) e de
 * "Silenciar"; o último é sempre "Apagar conversa" (design fase 6 §3).
 */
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
 * `pinnedCount`: as fixadas do topo, para o limite de 3 (BR-PIN-003).
 */
export function useConversationMenu(
  kind: ConversationListKind,
  pinnedCount = 0,
) {
  const { archive, unarchive } = useConversationArchive();
  const { togglePin } = useConversationPin();
  const { toggleMute } = useConversationMute();
  const pendingMute = usePendingMute();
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
    (conversation: MenuConversation) =>
      confirmClear(conversation.id, {
        wasArchived: conversation.archivedAt !== undefined,
      }),
    [confirmClear],
  );

  // O estado mostrado: o anterior enquanto a gravação não termina.
  const isShownMuted = useCallback(
    (conversation: MenuConversation) =>
      pendingMute.get(conversation.id) ?? isMuted(conversation),
    [pendingMute],
  );

  /** Os itens na ordem do design fase 6 §3; "Fixar" só na lista principal. */
  const entriesFor = useCallback(
    (conversation: MenuConversation): MenuEntry[] => [
      ...(kind === 'main'
        ? [
            {
              ...pinMenuAction(conversation.isPinned === true),
              run: () =>
                togglePin(
                  conversation,
                  conversation.isPinned === true,
                  pinnedCount,
                ),
            },
          ]
        : []),
      {
        ...muteMenuAction(isShownMuted(conversation)),
        run: () => toggleMute(conversation.id, isShownMuted(conversation)),
      },
      { ...menuAction, run: () => run(conversation) },
      { ...CLEAR_ACTION, isDestructive: true, run: () => clear(conversation) },
    ],
    [kind, togglePin, pinnedCount, isShownMuted, toggleMute, menuAction, run, clear],
  );

  const actionsFor = useCallback(
    (conversation: MenuConversation) =>
      entriesFor(conversation).map(entry => ({
        label: entry.label,
        onActivate: entry.run,
      })),
    [entriesFor],
  );

  const items: ActionSheetItem[] =
    target === null
      ? []
      : entriesFor(target).map(({ run: onPress, ...item }) => ({
          ...item,
          onPress,
        }));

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
