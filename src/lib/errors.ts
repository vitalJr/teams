import { FirebaseError } from 'firebase/app';
import { TimeoutError } from './timeout';

export type AppErrorCode =
  | 'not-authenticated'
  | 'user-not-found'
  | 'self-request'
  | 'already-contact'
  | 'request-already-received'
  | 'request-already-sent'
  | 'request-not-allowed'
  | 'request-blocked-by-me'
  | 'request-not-pending'
  | 'message-not-allowed'
  | 'not-group-admin'
  | 'profile-missing'
  | 'profile-not-allowed'
  | 'profile-unavailable'
  | 'sign-up-failed'
  | 'wrong-current-password'
  | 'weak-password'
  | 'password-change-unconfirmed'
  | 'name-change-unconfirmed'
  | 'photo-change-unconfirmed'
  | 'photo-unusable'
  | 'image-unavailable'
  | 'image-unusable'
  | 'account-deletion-failed'
  | 'validation'
  | 'unexpected';

/** Erro de domínio com mensagem já pronta para exibir ao usuário. */
export class AppError extends Error {
  constructor(readonly code: AppErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export const OFFLINE_MESSAGE = 'Sem conexão com a internet.';

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha incorretos.';

const FIREBASE_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/missing-password': 'Informe a senha.',
  // Mesmo número de PASSWORD_MIN_LENGTH (auth.schema): lib/ não importa modules/.
  'auth/weak-password': 'A senha precisa ter pelo menos 8 caracteres.',
  'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
  // Mesmo texto para os três: o login não pode revelar se o e-mail existe.
  'auth/invalid-credential': INVALID_CREDENTIALS_MESSAGE,
  'auth/user-not-found': INVALID_CREDENTIALS_MESSAGE,
  'auth/wrong-password': INVALID_CREDENTIALS_MESSAGE,
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/too-many-requests':
    'Muitas tentativas. Tente novamente em alguns minutos.',
  'auth/network-request-failed': OFFLINE_MESSAGE,
  PERMISSION_DENIED: 'Você não tem permissão para esta operação.',
};

/**
 * Código de um erro do Firebase. O Auth lança `FirebaseError`; o Realtime
 * Database rejeita gravações com um `Error` comum que tem `code`
 * (ex.: 'PERMISSION_DENIED').
 */
export function firebaseErrorCode(error: unknown): string | undefined {
  if (error instanceof FirebaseError) {
    return error.code;
  }
  if (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }
  return undefined;
}

/** Gravação ou leitura negada pelas Security Rules. */
export const isPermissionDenied = (error: unknown): boolean =>
  firebaseErrorCode(error) === 'PERMISSION_DENIED';

/** Converte qualquer erro em uma mensagem amigável, sem expor detalhes internos. */
export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  // Leitura ou gravação que não terminou: quase sempre falta de conexão.
  if (error instanceof TimeoutError) {
    return OFFLINE_MESSAGE;
  }
  const code = firebaseErrorCode(error);
  const known = code === undefined ? undefined : FIREBASE_MESSAGES[code];
  if (known !== undefined) {
    // Uma negação das regras que chega à tela pode ser regressão nas regras:
    // registra, como os erros inesperados, mas mostra o texto amigável.
    if (code === 'PERMISSION_DENIED') {
      console.error(error);
    }
    return known;
  }
  // Erros inesperados: registra para depuração, mas mostra texto genérico.
  console.error(error);
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
