import React from 'react';
import { IconButton } from '../ui';

/** Botão "Mais opções" à direita do cabeçalho do chat (screens.md §8). */
export function ChatOptionsButton({ onPress }: { onPress: () => void }) {
  return (
    <IconButton
      icon="ellipsis-horizontal"
      label="Mais opções"
      onPress={onPress}
    />
  );
}
