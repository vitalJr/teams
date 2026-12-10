import React from 'react';
import { StateView } from './StateView';

type ErrorStateProps = {
  /** Texto já amigável (de `toUserMessage`). */
  message: string;
  onRetry: () => void;
};

/** Erro ao carregar dados, com "Tentar de novo" (FR-DSG-002). */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <StateView
      tone="error"
      icon="alert-circle-outline"
      title="Não foi possível carregar"
      description={message}
      actionVariant="tonal"
      action={{ title: 'Tentar de novo', icon: 'refresh', onPress: onRetry }}
    />
  );
}
