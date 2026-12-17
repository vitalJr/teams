import type { AppErrorCode } from '../../lib/errors';
import { fieldError } from '../../lib/validation';
import {
  CurrentPasswordSchema,
  NewPasswordSchema,
  SAME_PASSWORD_MESSAGE,
} from './auth.schema';

/** Campos da tela Trocar senha, na ordem da tela (e do foco). */
export const CHANGE_PASSWORD_FIELDS = [
  'currentPassword',
  'newPassword',
  'confirmation',
] as const;

export type ChangePasswordField = (typeof CHANGE_PASSWORD_FIELDS)[number];
export type ChangePasswordValues = Record<ChangePasswordField, string>;
export type ChangePasswordErrors = Record<ChangePasswordField, string | null>;

/** Erros locais de cada campo, um por campo (screens.md §14.4, BR-ACS-007). */
export function changePasswordErrors({
  currentPassword,
  newPassword,
  confirmation,
}: ChangePasswordValues): ChangePasswordErrors {
  return {
    currentPassword: fieldError(CurrentPasswordSchema, currentPassword),
    newPassword: newPasswordError(newPassword, currentPassword),
    confirmation: confirmationError(confirmation, newPassword),
  };
}

function newPasswordError(
  newPassword: string,
  currentPassword: string,
): string | null {
  const ruleError = fieldError(NewPasswordSchema, newPassword);
  if (ruleError !== null) {
    return ruleError;
  }
  // Só compara com "Senha atual" preenchida; comparação exata, sem remover espaços.
  return currentPassword !== '' && newPassword === currentPassword
    ? SAME_PASSWORD_MESSAGE
    : null;
}

function confirmationError(
  confirmation: string,
  newPassword: string,
): string | null {
  if (confirmation === '') {
    return 'Confirme a nova senha.';
  }
  return confirmation === newPassword ? null : 'As senhas não conferem.';
}

/** Primeiro campo com erro, para receber o foco no envio, ou `null`. */
export function firstInvalidField(
  errors: ChangePasswordErrors,
): ChangePasswordField | null {
  return CHANGE_PASSWORD_FIELDS.find(field => errors[field] !== null) ?? null;
}

/**
 * Campo que mostra um erro do servidor (D32): senha atual errada e nova senha
 * recusada ficam no campo; os demais erros vão para o `InlineMessage`.
 */
export function serverErrorField(
  code: AppErrorCode | null,
): ChangePasswordField | null {
  if (code === 'wrong-current-password') {
    return 'currentPassword';
  }
  return code === 'weak-password' ? 'newPassword' : null;
}
