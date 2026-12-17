import React from 'react';
import { ActionSheet, type ActionSheetItem } from '../ui';

/** Rótulos das ações, também usados nas `accessibilityActions` de Contatos. */
export const REMOVE_CONTACT_LABEL = 'Remover contato';
export const BLOCK_LABEL = 'Bloquear';

type ContactActionsSheetProps = {
  /** Pessoa escolhida; `null` deixa a folha fechada. */
  contactName: string | null;
  /** Sem `onRemove` (ex.: conversa somente leitura), o item não aparece. */
  onRemove?: () => void;
  /** Sem `onBlock` (ex.: já bloqueado), o item não aparece. */
  onBlock?: () => void;
  onClose: () => void;
};

/**
 * Ações de uma pessoa: toque longo em Contatos e menu "…" do chat
 * (screens.md §5, §8 e §21.1). "Ver perfil" chega no STEP-PRF-03.
 */
export function ContactActionsSheet({
  contactName,
  onRemove,
  onBlock,
  onClose,
}: ContactActionsSheetProps) {
  const items: ActionSheetItem[] = [];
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

  return (
    <ActionSheet
      isVisible={contactName !== null && items.length > 0}
      title={contactName ?? undefined}
      items={items}
      onClose={onClose}
    />
  );
}
