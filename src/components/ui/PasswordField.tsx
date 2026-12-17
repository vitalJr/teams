import React, { useState } from 'react';
import { IconButton } from './IconButton';
import { TextField, type TextFieldProps } from './TextField';

type PasswordFieldProps = Omit<TextFieldProps, 'label' | 'trailing'> & {
  label?: string;
  /**
   * O que o botão mostra ou oculta, em minúsculas (components.md §3): rótulo
   * "Mostrar {visibilityLabel}" / "Ocultar {visibilityLabel}".
   */
  visibilityLabel?: string;
};

/** Campo de senha com o botão "Mostrar senha" / "Ocultar senha". */
export function PasswordField({
  label = 'Senha',
  visibilityLabel = 'senha',
  ...props
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      label={label}
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!isVisible}
      trailing={
        <IconButton
          icon={isVisible ? 'eye-off-outline' : 'eye-outline'}
          label={`${isVisible ? 'Ocultar' : 'Mostrar'} ${visibilityLabel}`}
          onPress={() => setIsVisible(visible => !visible)}
        />
      }
    />
  );
}
