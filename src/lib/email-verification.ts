// Estado do aviso "Confirme seu e-mail" (FR-ACS-002, screens.md §11), sem React.

import { TimeoutError } from './timeout';

/** Espera entre dois reenvios do e-mail de verificação (BR-ACS-003). */
export const RESEND_WAIT_MS = 60_000;

export type EmailVerificationState = {
  /** `unknown` até a primeira conferência na abertura: o aviso não aparece (§11.7). */
  status: 'unknown' | 'unverified' | 'verified';
  /** O último "Já confirmei" não encontrou a confirmação (§11.3). */
  isNotYetConfirmed: boolean;
  isChecking: boolean;
  isResending: boolean;
  /** Horário do último reenvio com sucesso; só na memória (BR-ACS-003, 1A). */
  resentAt: number | null;
};

export type EmailVerificationEvent =
  /** A Home abriu (login ou app reaberto): o aviso espera a conferência de novo (§11.7). */
  | { type: 'homeOpened' }
  /** Conferência na abertura da Home (ou o valor guardado, se ela falhar). */
  | { type: 'opened'; isVerified: boolean }
  | { type: 'checkStarted' }
  /** Resultado do "Já confirmei". */
  | { type: 'checkFinished'; isVerified: boolean }
  | { type: 'checkFailed' }
  /** Conferência silenciosa ao voltar para a frente (BR-ACS-006, 3B). */
  | { type: 'foregroundChecked'; isVerified: boolean }
  | { type: 'resendStarted' }
  | { type: 'resendSucceeded'; at: number }
  | { type: 'resendFailed' }
  /** O envio passou do tempo limite: pode ter saído; a espera começa igual (§11.4). */
  | { type: 'resendUnconfirmed'; at: number };

export const NOT_YET_CONFIRMED_MESSAGE =
  'Ainda não identificamos a confirmação. Abra o link enviado para seu e-mail.';

/** Snackbar quando não se sabe se o reenvio saiu (tempo esgotado). */
export const RESEND_UNCONFIRMED_MESSAGE =
  'O envio pode não ter sido concluído. Se o e-mail não chegar, tente novamente em 1 minuto.';

export const initialEmailVerificationState: EmailVerificationState = {
  status: 'unknown',
  isNotYetConfirmed: false,
  isChecking: false,
  isResending: false,
  resentAt: null,
};

/** Próximo estado do aviso. Depois de confirmado, nada traz o aviso de volta. */
export function emailVerificationReducer(
  state: EmailVerificationState,
  event: EmailVerificationEvent,
): EmailVerificationState {
  switch (event.type) {
    case 'homeOpened':
      // Só a espera do reenvio sobrevive (BR-ACS-003); o resto volta ao
      // início para não mostrar um aviso velho antes da conferência.
      return state.status === 'verified'
        ? state
        : { ...initialEmailVerificationState, resentAt: state.resentAt };
    case 'opened':
      return state.status === 'verified'
        ? state
        : { ...state, status: event.isVerified ? 'verified' : 'unverified' };
    case 'checkStarted':
      return { ...state, isChecking: true };
    case 'checkFinished':
      return event.isVerified
        ? { ...state, isChecking: false, status: 'verified' }
        : { ...state, isChecking: false, isNotYetConfirmed: true };
    case 'checkFailed':
      return { ...state, isChecking: false };
    case 'foregroundChecked':
      // Sem confirmação, nada muda: o texto não vira "Ainda não identificamos…".
      return event.isVerified ? { ...state, status: 'verified' } : state;
    case 'resendStarted':
      return { ...state, isResending: true };
    case 'resendSucceeded':
      return {
        ...state,
        isResending: false,
        isNotYetConfirmed: false,
        resentAt: event.at,
      };
    case 'resendFailed':
      return { ...state, isResending: false };
    case 'resendUnconfirmed':
      return { ...state, isResending: false, resentAt: event.at };
  }
}

/** O aviso só aparece quando se sabe que o e-mail não foi confirmado (BR-ACS-006). */
export function isEmailNoticeVisible(state: EmailVerificationState): boolean {
  return state.status === 'unverified';
}

/** A conferência ao voltar para a frente só roda com o aviso visível e sem "Já confirmei" em andamento. */
export function shouldCheckOnForeground(
  state: EmailVerificationState,
): boolean {
  return isEmailNoticeVisible(state) && !state.isChecking;
}

/** Segundos que faltam para liberar o reenvio (60 → 1); 0 quando liberado. */
export function resendWaitSeconds(
  resentAt: number | null,
  now: number,
): number {
  if (resentAt === null) {
    return 0;
  }
  const remainingMs = Math.min(RESEND_WAIT_MS, resentAt + RESEND_WAIT_MS - now);
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

/** Texto do aviso: o "ainda não" fica até o próximo "Já confirmei" ou reenvio (§11.3). */
export function emailNoticeMessage(
  state: EmailVerificationState,
  email: string,
): string {
  return state.isNotYetConfirmed
    ? NOT_YET_CONFIRMED_MESSAGE
    : `Enviamos um link para ${email}.`;
}

export type EmailNoticeButton = {
  title: string;
  accessibilityLabel: string;
  isLoading: boolean;
  disabled: boolean;
};

/** "Já confirmei": spinner enquanto confere (§11.3). */
export function confirmButton(
  state: EmailVerificationState,
): EmailNoticeButton {
  return {
    title: 'Já confirmei',
    accessibilityLabel: state.isChecking
      ? 'Verificando confirmação'
      : 'Já confirmei',
    isLoading: state.isChecking,
    disabled: false,
  };
}

/** "Reenviar e-mail": spinner, espera com contagem ou desabilitado durante o "Já confirmei" (§11.4). */
export function resendButton(
  state: EmailVerificationState,
  waitSeconds: number,
): EmailNoticeButton {
  if (state.isResending) {
    return {
      title: 'Reenviar e-mail',
      accessibilityLabel: 'Reenviando e-mail',
      isLoading: true,
      disabled: false,
    };
  }
  if (waitSeconds > 0) {
    return {
      title: `Reenviar em ${waitSeconds} s`,
      accessibilityLabel: `Reenviar e-mail, disponível em ${waitSeconds} segundos`,
      isLoading: false,
      disabled: true,
    };
  }
  return {
    title: 'Reenviar e-mail',
    accessibilityLabel: 'Reenviar e-mail',
    isLoading: false,
    disabled: state.isChecking,
  };
}

/**
 * Um reenvio que passou do tempo limite pode ter chegado ao Firebase: tratar
 * como falha liberaria o botão e geraria e-mail duplicado ou "Muitas
 * tentativas". Os demais erros são falhas certas.
 */
export function isResendOutcomeUnknown(error: unknown): boolean {
  return error instanceof TimeoutError;
}

/**
 * Resultado de uma conferência ou envio só vale se a mesma conta ainda está
 * logada (uma troca rápida de conta não pode mexer no aviso da outra).
 */
export function isSameSession(
  requestUid: string,
  currentUid: string | null,
): boolean {
  return requestUid === currentUid;
}
