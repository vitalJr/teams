import { useCallback, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { CLEAR_CONVERSATION_LABEL } from '../lib/clear-conversation';
import { GROUP_INFO_LABEL, LEAVE_GROUP_LABEL } from '../lib/group-info';
import { muteMenuAction } from '../lib/mute';
import { pinMenuAction } from '../lib/pin';

/** Cada ação só aparece quando existe (ex.: "Sair do grupo" só para membro ativo). */
export type GroupChatMenuActions = {
  onOpenInfo?: () => void;
  /** "Fixar" / "Desafixar": só com a lista carregada e não arquivado (FR-PIN-001). */
  onTogglePin?: () => void;
  isPinned?: boolean;
  /** "Silenciar" / "Reativar avisos": só com o resumo carregado (FR-MUT-001). */
  onToggleMute?: () => void;
  isMuted?: boolean;
  onLeave?: () => void;
  onClear?: () => void;
};

/** Itens do "Mais opções" do chat do grupo, na ordem de screens.md §26.4 e do design fase 6 §3. */
export function groupChatMenuItems({
  onOpenInfo,
  onTogglePin,
  isPinned = false,
  onToggleMute,
  isMuted = false,
  onLeave,
  onClear,
}: GroupChatMenuActions): ActionSheetItem[] {
  const items: ActionSheetItem[] = [];
  if (onOpenInfo !== undefined) {
    items.push({
      label: GROUP_INFO_LABEL,
      icon: 'information-circle-outline',
      onPress: onOpenInfo,
    });
  }
  if (onTogglePin !== undefined) {
    items.push({ ...pinMenuAction(isPinned), onPress: onTogglePin });
  }
  if (onToggleMute !== undefined) {
    items.push({ ...muteMenuAction(isMuted), onPress: onToggleMute });
  }
  if (onLeave !== undefined) {
    items.push({
      label: LEAVE_GROUP_LABEL,
      icon: 'exit-outline',
      isDestructive: true,
      onPress: onLeave,
    });
  }
  if (onClear !== undefined) {
    items.push({
      label: CLEAR_CONVERSATION_LABEL,
      icon: 'trash-outline',
      isDestructive: true,
      onPress: onClear,
    });
  }
  return items;
}

/**
 * "Mais opções" do chat do grupo (screens.md §26.4): membro ativo vê "Dados
 * do grupo", "Sair do grupo" e "Apagar conversa"; quem saiu, sem "Sair".
 */
export function useGroupChatMenu(
  groupName: string,
  actions: GroupChatMenuActions,
) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);

  return {
    open,
    sheet: {
      isVisible: isOpen,
      title: groupName,
      items: groupChatMenuItems(actions),
      onClose: () => setIsOpen(false),
    },
  };
}
