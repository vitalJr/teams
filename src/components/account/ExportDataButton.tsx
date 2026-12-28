import React from 'react';
import {
  EXPORT_BUTTON_HINT,
  EXPORT_BUTTON_LABEL,
  EXPORT_GENERATING_LABEL,
} from '../../lib/data-export';
import { Button } from '../ui';

type ExportDataButtonProps = {
  isGenerating: boolean;
  onPress: () => void;
};

/**
 * "Baixar meus dados" (screens.md §16.3): `Button outline`; durante a geração,
 * spinner + "Gerando arquivo…" (lido como ocupado). Fica só na tela
 * informativa da exclusão (Q-DEL-7 = A).
 */
export function ExportDataButton({
  isGenerating,
  onPress,
}: ExportDataButtonProps) {
  return (
    <Button
      variant="outline"
      icon="download-outline"
      title={EXPORT_BUTTON_LABEL}
      loadingTitle={EXPORT_GENERATING_LABEL}
      isLoading={isGenerating}
      accessibilityHint={EXPORT_BUTTON_HINT}
      onPress={onPress}
    />
  );
}
