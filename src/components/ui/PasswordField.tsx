import React, { useState } from 'react';
import { IconButton } from './IconButton';
import { TextField, type TextFieldProps } from './TextField';

type PasswordFieldProps = Omit<TextFieldProps, 'label' | 'trailing'> & {
  label?: string;
};

/** Campo de senha com o botão "Mostrar senha" / "Ocultar senha". */
export function PasswordField({
  label = 'Senha',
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
          label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
          onPress={() => setIsVisible(visible => !visible)}
        />
      }
    />
  );
}
