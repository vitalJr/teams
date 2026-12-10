import { FirebaseError } from 'firebase/app';

export type AppErrorCode =
  | 'not-authenticated'
  | 'user-not-found'
  | 'self-request'
  | 'already-contact'
  | 'request-already-received'
  | 'profile-missing'
  | 'validation'
  | 'unexpected';

/** Erro de domínio com mensagem já pronta para exibir ao usuário. */
export class AppError extends Error {
  constructor(readonly code: AppErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

const FIREBASE_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/missing-password': 'Informe a senha.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/too-many-requests':
    'Muitas tentativas. Tente novamente em alguns minutos.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  PERMISSION_DENIED: 'Você não tem permissão para esta operação.',
};

/** Converte qualquer erro em uma mensagem amigável, sem expor detalhes internos. */
export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  if (error instanceof FirebaseError) {
    const known = FIREBASE_MESSAGES[error.code];
    if (known !== undefined) {
      return known;
    }
  }
  // Erros inesperados: registra para depuração, mas mostra texto genérico.
  console.error(error);
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
