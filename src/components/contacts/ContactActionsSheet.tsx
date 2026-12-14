import React from 'react';
import { ActionSheet } from '../ui';

/** Rótulo da ação, também usado nas `accessibilityActions` do item de Contatos. */
export const REMOVE_CONTACT_LABEL = 'Remover contato';

type ContactActionsSheetProps = {
  /** Contato escolhido; `null` deixa a folha fechada. */
  contactName: string | null;
  onRemove: () => void;
  onClose: () => void;
};

/**
 * Ações de um contato: toque longo em Contatos e menu "…" do chat
 * (screens.md §5 e §8). "Ver perfil" e "Bloquear" chegam nos passos deles.
 */
export function ContactActionsSheet({
  contactName,
  onRemove,
  onClose,
}: ContactActionsSheetProps) {
  return (
    <ActionSheet
      isVisible={contactName !== null}
      title={contactName ?? undefined}
      items={[
        {
          label: REMOVE_CONTACT_LABEL,
          icon: 'person-remove-outline',
          isDestructive: true,
          onPress: onRemove,
        },
      ]}
      onClose={onClose}
    />
  );
}
