import { FirebaseError } from 'firebase/app';
import {
  AppError,
  firebaseErrorCode,
  isPermissionDenied,
  toUserMessage,
} from '../src/lib/errors';
import { PASSWORD_MIN_LENGTH } from '../src/modules/auth/auth.schema';
import { TimeoutError } from '../src/lib/timeout';

// O Realtime Database rejeita gravações com um Error comum que tem `code`.
const databaseError = (code: string) =>
  Object.assign(new Error(`${code}: details`), { code });

describe('firebaseErrorCode', () => {
  it('should read the code of an Auth FirebaseError', () => {
    expect(
      firebaseErrorCode(new FirebaseError('auth/invalid-email', 'x')),
    ).toBe('auth/invalid-email');
  });

  it('should read the code of a Realtime Database error', () => {
    expect(firebaseErrorCode(databaseError('PERMISSION_DENIED'))).toBe(
      'PERMISSION_DENIED',
    );
  });

  it('should return undefined for errors without a code', () => {
    expect(firebaseErrorCode(new Error('boom'))).toBeUndefined();
    expect(firebaseErrorCode('boom')).toBeUndefined();
  });
});

describe('isPermissionDenied', () => {
  it('should be true for a write denied by the rules', () => {
    expect(isPermissionDenied(databaseError('PERMISSION_DENIED'))).toBe(true);
  });

  it('should be false for other errors', () => {
    expect(isPermissionDenied(databaseError('UNAVAILABLE'))).toBe(false);
    expect(isPermissionDenied(new Error('boom'))).toBe(false);
  });
});

describe('toUserMessage', () => {
  it('should show the message of a domain error', () => {
    expect(
      toUserMessage(
        new AppError(
          'request-already-received',
          'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
        ),
      ),
    ).toBe('Este usuário já te enviou um pedido. Veja na aba Pedidos.');
  });

  it('should translate a Realtime Database permission error and log it', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const error = databaseError('PERMISSION_DENIED');

    expect(toUserMessage(error)).toBe(
      'Você não tem permissão para esta operação.',
    );
    expect(spy).toHaveBeenCalledWith(error);
    spy.mockRestore();
  });

  it('should translate a weak password with the current minimum length', () => {
    expect(toUserMessage(new FirebaseError('auth/weak-password', 'x'))).toBe(
      `A senha precisa ter pelo menos ${String(
        PASSWORD_MIN_LENGTH,
      )} caracteres.`,
    );
  });

  it('should not log known Auth errors', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    toUserMessage(new FirebaseError('auth/invalid-email', 'x'));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('should translate a known Auth error', () => {
    expect(
      toUserMessage(new FirebaseError('auth/invalid-credential', 'x')),
    ).toBe('E-mail ou senha incorretos.');
  });

  it.each(['auth/user-not-found', 'auth/wrong-password'])(
    'should not reveal whether the email exists on %s',
    code => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(toUserMessage(new FirebaseError(code, 'x'))).toBe(
        'E-mail ou senha incorretos.',
      );
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    },
  );

  it('should show a generic message for unknown errors', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(toUserMessage(new Error('internal detail'))).toBe(
      'Ocorreu um erro inesperado. Tente novamente.',
    );
    spy.mockRestore();
  });
});

describe('toUserMessage with a timeout', () => {
  it('should show the offline message for an operation that timed out', () => {
    expect(toUserMessage(new TimeoutError())).toBe(
      'Sem conexão com a internet.',
    );
  });
});
