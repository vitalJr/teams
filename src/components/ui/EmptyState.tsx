import React from 'react';
import type { IconName } from './icons';
import { StateView, type StateAction } from './StateView';

export type EmptyStateProps = {
  icon: IconName;
  title: string;
  /** Texto que orienta o próximo passo (FR-DSG-002). */
  description?: string;
  action?: StateAction;
  /** `false` dentro de algo que já rola (ex.: lista vazia). */
  isScrollable?: boolean;
};

/** Estado vazio de uma lista ou tela. */
export function EmptyState(props: EmptyStateProps) {
  return <StateView {...props} />;
}
