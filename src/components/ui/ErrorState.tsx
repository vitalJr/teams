import React from 'react';
import { StateView, type StateAction } from './StateView';

type ErrorStateProps = {
  /** Texto já amigável (de `toUserMessage`). */
  message: string;
  onRetry: () => void;
  title?: string;
  /** Ação de texto abaixo de "Tentar de novo" (ex.: "Sair"). */
  secondaryAction?: StateAction;
  /** `false` dentro de algo que já rola (ex.: tela com `ScrollView`). */
  isScrollable?: boolean;
};

/** Erro ao carregar dados, com "Tentar de novo" (FR-DSG-002). */
export function ErrorState({
  message,
  onRetry,
  title = 'Não foi possível carregar',
  secondaryAction,
  isScrollable,
}: ErrorStateProps) {
  return (
    <StateView
      tone="error"
      icon="alert-circle-outline"
      title={title}
      description={message}
      actionVariant="tonal"
      action={{ title: 'Tentar de novo', icon: 'refresh', onPress: onRetry }}
      secondaryAction={secondaryAction}
      isScrollable={isScrollable}
    />
  );
}
