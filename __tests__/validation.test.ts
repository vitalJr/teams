import { z } from 'zod';
import { fieldError } from '../src/lib/validation';
import {
  EmailSchema,
  NewPasswordSchema,
  PasswordSchema,
} from '../src/modules/auth/auth.schema';

describe('fieldError', () => {
  it('should return null for a valid value', () => {
    expect(fieldError(EmailSchema, 'ana@example.com')).toBeNull();
  });

  it('should return the message of the first problem', () => {
    expect(fieldError(z.string().min(3, 'Curto demais.'), 'a')).toBe(
      'Curto demais.',
    );
  });
});

describe('auth field messages', () => {
  it('should ask for the email when it is empty', () => {
    expect(fieldError(EmailSchema, '   ')).toBe('Digite seu e-mail.');
  });

  it('should reject a malformed email', () => {
    expect(fieldError(EmailSchema, 'ana@')).toBe('E-mail inválido.');
  });

  it('should ask for the password on sign in when it is empty', () => {
    expect(fieldError(PasswordSchema, '')).toBe('Digite sua senha.');
  });

  it('should require the minimum length for a new password', () => {
    expect(fieldError(NewPasswordSchema, '12345')).toBe(
      'A senha precisa ter pelo menos 6 caracteres.',
    );
    expect(fieldError(NewPasswordSchema, '123456')).toBeNull();
  });
});
