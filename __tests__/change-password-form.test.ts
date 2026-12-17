import {
  changePasswordErrors,
  firstInvalidField,
  serverErrorField,
  type ChangePasswordValues,
} from '../src/modules/auth/change-password-form';

const VALID: ChangePasswordValues = {
  currentPassword: 'abc123',
  newPassword: 'abc12345',
  confirmation: 'abc12345',
};

const errorsFor = (changes: Partial<ChangePasswordValues>) =>
  changePasswordErrors({ ...VALID, ...changes });

describe('changePasswordErrors (BR-ACS-007, screens.md §14.4)', () => {
  it('should have no errors for an old 6 character current password and a valid new one', () => {
    expect(errorsFor({})).toEqual({
      currentPassword: null,
      newPassword: null,
      confirmation: null,
    });
  });

  it('should accept a 7 character current password', () => {
    expect(errorsFor({ currentPassword: 'abc1234' }).currentPassword).toBe(
      null,
    );
  });

  it('should ask for the current password when it is empty', () => {
    expect(errorsFor({ currentPassword: '' }).currentPassword).toBe(
      'Digite sua senha atual.',
    );
  });

  it('should reject a new password with less than 8 characters', () => {
    expect(
      errorsFor({ newPassword: 'abc1234', confirmation: 'abc1234' })
        .newPassword,
    ).toBe('A senha precisa ter pelo menos 8 caracteres.');
  });

  it('should reject an empty new password with the minimum length message', () => {
    expect(errorsFor({ newPassword: '' }).newPassword).toBe(
      'A senha precisa ter pelo menos 8 caracteres.',
    );
  });

  it('should reject a new password with more than 128 characters', () => {
    const longPassword = 'a'.repeat(129);
    expect(
      errorsFor({ newPassword: longPassword, confirmation: longPassword })
        .newPassword,
    ).toBe('A senha pode ter no máximo 128 caracteres.');
  });

  it('should count an emoji as one character', () => {
    expect(
      errorsFor({ newPassword: 'abcdefg😀', confirmation: 'abcdefg😀' })
        .newPassword,
    ).toBe(null);
  });

  it('should reject a new password equal to the typed current one', () => {
    expect(
      errorsFor({
        currentPassword: 'abc12345',
        newPassword: 'abc12345',
        confirmation: 'abc12345',
      }).newPassword,
    ).toBe('A nova senha deve ser diferente da atual.');
  });

  it('should compare with the current password exactly, keeping spaces', () => {
    expect(
      errorsFor({
        currentPassword: 'abc12345',
        newPassword: 'abc12345 ',
        confirmation: 'abc12345 ',
      }).newPassword,
    ).toBe(null);
  });

  it('should ask for the confirmation when it is empty', () => {
    expect(errorsFor({ confirmation: '' }).confirmation).toBe(
      'Confirme a nova senha.',
    );
  });

  it('should report a confirmation that does not match the new password', () => {
    expect(errorsFor({ confirmation: 'abc12346' }).confirmation).toBe(
      'As senhas não conferem.',
    );
  });

  it('should revalidate the confirmation when the new password changes', () => {
    expect(errorsFor({ newPassword: 'xyz12345' }).confirmation).toBe(
      'As senhas não conferem.',
    );
  });
});

describe('firstInvalidField', () => {
  it('should pick the first field with an error, in screen order', () => {
    const errors = errorsFor({ currentPassword: '', confirmation: '' });
    expect(firstInvalidField(errors)).toBe('currentPassword');
  });

  it('should pick the confirmation when it is the only error', () => {
    expect(firstInvalidField(errorsFor({ confirmation: 'x' }))).toBe(
      'confirmation',
    );
  });

  it('should return null when every field is valid', () => {
    expect(firstInvalidField(errorsFor({}))).toBe(null);
  });
});

describe('serverErrorField (D32)', () => {
  it('should show a wrong current password on the current password field', () => {
    expect(serverErrorField('wrong-current-password')).toBe('currentPassword');
  });

  it('should show a password refused by the server on the new password field', () => {
    expect(serverErrorField('weak-password')).toBe('newPassword');
  });

  it.each(['password-change-unconfirmed', 'unexpected', null] as const)(
    'should leave %s for the message above the button',
    code => {
      expect(serverErrorField(code)).toBe(null);
    },
  );
});
