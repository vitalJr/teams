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

  it('should reject a new password with 7 characters (BR-ACS-001)', () => {
    expect(fieldError(NewPasswordSchema, 'abc1234')).toBe(
      'A senha precisa ter pelo menos 8 caracteres.',
    );
  });

  it('should accept a new password with 8 characters', () => {
    expect(fieldError(NewPasswordSchema, 'abc12345')).toBeNull();
  });

  it('should accept a new password with 128 characters', () => {
    expect(fieldError(NewPasswordSchema, 'a'.repeat(128))).toBeNull();
  });

  it('should reject a new password with 129 characters', () => {
    expect(fieldError(NewPasswordSchema, 'a'.repeat(129))).toBe(
      'A senha pode ter no máximo 128 caracteres.',
    );
  });

  it('should accept any character in a new password', () => {
    expect(fieldError(NewPasswordSchema, 'çã 😀 !@#$%')).toBeNull();
  });

  it('should count an emoji as one character: 4 emoji are rejected', () => {
    expect(fieldError(NewPasswordSchema, '😀'.repeat(4))).toBe(
      'A senha precisa ter pelo menos 8 caracteres.',
    );
  });

  it('should accept a new password with 8 emoji', () => {
    expect(fieldError(NewPasswordSchema, '😀'.repeat(8))).toBeNull();
  });

  it('should accept a new password with 128 emoji', () => {
    expect(fieldError(NewPasswordSchema, '😀'.repeat(128))).toBeNull();
  });

  it('should reject a new password with 129 emoji', () => {
    expect(fieldError(NewPasswordSchema, '😀'.repeat(129))).toBe(
      'A senha pode ter no máximo 128 caracteres.',
    );
  });

  it('should accept a 6 character password on sign in (S-ACS-2)', () => {
    expect(fieldError(PasswordSchema, '123456')).toBeNull();
  });
});
