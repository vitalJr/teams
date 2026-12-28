import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { TextFieldRef } from '../components/ui';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { PasswordSchema } from '../modules/auth/auth.schema';
import { useAsyncAction } from './useAsyncAction';
import { useIsConnected } from './useConnection';
import { useField } from './useField';

/**
 * Senha das telas "Confirmar exclusão" e "Exclusão incompleta" (screens.md
 * §16.2): campo vazio e senha errada ficam no campo; sem internet (conferido
 * no toque) e as demais falhas, na mensagem acima do botão. A falha da
 * exclusão limpa o campo. `initialError`: a volta do resultado incerto.
 */
export function useDeletionPasswordForm(
  action: (password: string) => Promise<void>,
  initialError: string | null = null,
) {
  const password = useField(PasswordSchema);
  const isConnected = useIsConnected();
  const submission = useAsyncAction(action);
  const [localError, setLocalError] = useState(initialError);
  // Guarda síncrona: "done" no teclado + toque no botão no mesmo quadro.
  const isSubmitting = useRef(false);
  const fieldRef = useRef<TextFieldRef>(null);
  const isWrongPassword = submission.errorCode === 'wrong-current-password';
  const isDeletionFailed = submission.errorCode === 'account-deletion-failed';
  const resetPassword = password.reset;

  useEffect(() => {
    if (isWrongPassword && submission.error !== null) {
      focusWithError(fieldRef.current, submission.error);
    }
  }, [isWrongPassword, submission.error]);

  useEffect(() => {
    if (isDeletionFailed) {
      resetPassword();
    }
  }, [isDeletionFailed, resetPassword]);

  const onChangeText = (value: string) => {
    password.setValue(value);
    if (isWrongPassword) {
      submission.clearError();
    }
  };

  const submit = async () => {
    if (isSubmitting.current) {
      return;
    }
    setLocalError(null);
    submission.clearError();
    if (!password.validate()) {
      fieldRef.current?.focus();
      return;
    }
    if (!isConnected) {
      setLocalError(OFFLINE_MESSAGE);
      return;
    }
    isSubmitting.current = true;
    const isDone = await submission.run(password.value);
    // Com sucesso continua travado: a tela da sessão vai mudar.
    isSubmitting.current = isDone;
  };

  return {
    fieldRef,
    value: password.value,
    onChangeText,
    onBlur: password.onBlur,
    fieldError: isWrongPassword ? submission.error : password.error,
    message: localError ?? (isWrongPassword ? null : submission.error),
    isRunning: submission.isRunning,
    submit,
  };
}

/** Foco no campo com erro; no iOS o erro também é anunciado (como no Trocar senha). */
function focusWithError(field: TextFieldRef | null, message: string) {
  field?.focus();
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibility(message);
  }
}
