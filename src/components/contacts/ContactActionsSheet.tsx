import React from 'react';
import { CLEAR_CONVERSATION_LABEL } from '../../lib/clear-conversation';
import { muteMenuAction } from '../../lib/mute';
import { pinMenuAction } from '../../lib/pin';
import { ActionSheet, type ActionSheetItem } from '../ui';

/** Rótulos das ações, também usados nas `accessibilityActions` de Contatos. */
export const VIEW_PROFILE_LABEL = 'Ver perfil';
export const REMOVE_CONTACT_LABEL = 'Remover contato';
export const BLOCK_LABEL = 'Bloquear';
/** Dica do leitor de tela de quem abre o perfil (cabeçalho do chat, itens de Pedidos). */
export const OPEN_PROFILE_HINT = 'Abre o perfil.';

type ContactActionsSheetProps = {
  /** Pessoa escolhida; `null` deixa a folha fechada. */
  contactName: string | null;
  /** "Ver perfil", sempre o primeiro item (screens.md §12.1). */
  onViewProfile?: () => void;
  /** Só no chat com a lista carregada e não arquivada: "Fixar" / "Desafixar" (FR-PIN-001). */
  onTogglePin?: () => void;
  isPinned?: boolean;
  /** Só no chat com resumo: "Silenciar" / "Reativar avisos", logo depois de "Ver perfil" (FR-MUT-001). */
  onToggleMute?: () => void;
  /** Estado mostrado da conversa: escolhe o texto do item de silenciar. */
  isMuted?: boolean;
  /** Sem `onRemove` (ex.: conversa somente leitura), o item não aparece. */
  onRemove?: () => void;
  /** Sem `onBlock` (ex.: já bloqueado), o item não aparece. */
  onBlock?: () => void;
  /** Só no chat com resumo: "Apagar conversa", sempre o último (screens.md §24.6). */
  onClearConversation?: () => void;
  onClose: () => void;
};

/**
 * Ações de uma pessoa: toque longo em Contatos e menu "…" do chat
 * (screens.md §5, §8, §12.1 e §21.1).
 */
export function ContactActionsSheet({
  contactName,
  onViewProfile,
  onTogglePin,
  isPinned = false,
  onToggleMute,
  isMuted = false,
  onRemove,
  onBlock,
  onClearConversation,
  onClose,
}: ContactActionsSheetProps) {
  const items: ActionSheetItem[] = [];
  if (onViewProfile !== undefined) {
    items.push({
      label: VIEW_PROFILE_LABEL,
      icon: 'person-outline',
      onPress: onViewProfile,
    });
  }
  if (onTogglePin !== undefined) {
    items.push({ ...pinMenuAction(isPinned), onPress: onTogglePin });
  }
  if (onToggleMute !== undefined) {
    items.push({ ...muteMenuAction(isMuted), onPress: onToggleMute });
  }
  if (onRemove !== undefined) {
    items.push({
      label: REMOVE_CONTACT_LABEL,
      icon: 'person-remove-outline',
      isDestructive: true,
      onPress: onRemove,
    });
  }
  if (onBlock !== undefined) {
    items.push({
      label: BLOCK_LABEL,
      icon: 'ban-outline',
      isDestructive: true,
      onPress: onBlock,
    });
  }
  if (onClearConversation !== undefined) {
    items.push({
      label: CLEAR_CONVERSATION_LABEL,
      icon: 'trash-outline',
      isDestructive: true,
      onPress: onClearConversation,
    });
  }

  return (
    <ActionSheet
      isVisible={contactName !== null && items.length > 0}
      title={contactName ?? undefined}
      items={items}
      onClose={onClose}
    />
  );
}
