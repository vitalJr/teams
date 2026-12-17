import { useCallback, useState } from 'react';
import {
  changePasswordErrors,
  firstInvalidField,
  type ChangePasswordField,
  type ChangePasswordValues,
} from '../modules/auth/change-password-form';

const EMPTY_VALUES: ChangePasswordValues = {
  currentPassword: '',
  newPassword: '',
  confirmation: '',
};

const UNTOUCHED: Record<ChangePasswordField, boolean> = {
  currentPassword: false,
  newPassword: false,
  confirmation: false,
};

/**
 * Campos da tela Trocar senha (screens.md §14.4). Como no `useField`, o erro
 * aparece depois de sair do campo ou no envio e some quando o valor fica
 * válido; os erros são recalculados a cada mudança, então "Confirmar" e
 * "Nova senha" se revalidam quando o campo de que dependem muda.
 */
export function useChangePasswordForm() {
  const [values, setValues] = useState(EMPTY_VALUES);
  const [touched, setTouched] = useState(UNTOUCHED);
  const errors = changePasswordErrors(values);

  const setValue = useCallback((field: ChangePasswordField, value: string) => {
    setValues(current => ({ ...current, [field]: value }));
  }, []);

  const markTouched = useCallback((field: ChangePasswordField) => {
    setTouched(current => ({ ...current, [field]: true }));
  }, []);

  /** Mostra todos os erros e devolve o primeiro campo inválido, ou `null`. */
  const validateAll = (): ChangePasswordField | null => {
    setTouched({ currentPassword: true, newPassword: true, confirmation: true });
    return firstInvalidField(errors);
  };

  const visibleError = (field: ChangePasswordField) =>
    touched[field] ? errors[field] : null;

  return { values, errors, setValue, markTouched, validateAll, visibleError };
}
