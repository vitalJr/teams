import React from 'react';
import { ActionSheet, type ActionSheetItem } from '../ui';

type FailedMessageSheetProps = {
  isVisible: boolean;
  canRetry: boolean;
  canDelete: boolean;
  onRetry: () => void;
  onDelete: () => void;
  onClose: () => void;
};

/**
 * Menu da mensagem não enviada (FR-DLV-003): "Tentar de novo" some na recusa
 * por permissão; "Apagar" some enquanto o envio está com o SDK (Q-DLV-10).
 */
export function FailedMessageSheet({
  isVisible,
  canRetry,
  canDelete,
  onRetry,
  onDelete,
  onClose,
}: FailedMessageSheetProps) {
  const items: ActionSheetItem[] = [];
  if (canRetry) {
    items.push({ label: 'Tentar de novo', icon: 'refresh', onPress: onRetry });
  }
  if (canDelete) {
    items.push({
      label: 'Apagar',
      icon: 'trash-outline',
      onPress: onDelete,
      isDestructive: true,
    });
  }
  return (
    <ActionSheet
      isVisible={isVisible}
      title="Mensagem não enviada"
      items={items}
      onClose={onClose}
    />
  );
}
