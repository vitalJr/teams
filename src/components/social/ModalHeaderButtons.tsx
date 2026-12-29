import React from 'react';
import { Button } from '../ui';

/** "Cancelar" no cabeçalho de um modal de formulário social. */
export function cancelButtonFor(onPress: () => void, disabled = false) {
  return () => (
    <Button
      title="Cancelar"
      variant="text"
      size="sm"
      disabled={disabled}
      onPress={onPress}
    />
  );
}

/** Botão de enviar do modal (`filled sm`); desabilitado sem conteúdo. */
export function submitButtonFor({
  title,
  isEnabled,
  isLoading,
  onPress,
}: {
  title: string;
  isEnabled: boolean;
  isLoading: boolean;
  onPress: () => void;
}) {
  return () => (
    <Button
      title={title}
      size="sm"
      disabled={!isEnabled}
      isLoading={isLoading}
      onPress={onPress}
    />
  );
}
