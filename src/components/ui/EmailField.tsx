import React from 'react';
import { TextField, type TextFieldProps } from './TextField';

type EmailFieldProps = Omit<TextFieldProps, 'label'> & { label?: string };

/** Campo de e-mail já configurado (teclado, autocompletar, sem maiúsculas). */
export function EmailField({ label = 'E-mail', ...props }: EmailFieldProps) {
  return (
    <TextField
      label={label}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      keyboardType="email-address"
      textContentType="emailAddress"
      {...props}
    />
  );
}
