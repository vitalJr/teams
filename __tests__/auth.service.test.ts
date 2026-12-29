import {
  databaseMock,
  fakeSnapshot,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { FirebaseError } from 'firebase/app';
import { toUserMessage } from '../src/lib/errors';
import {
  changePassword,
  checkProfile,
  completeProfile,
  EMAIL_VERIFICATION_TIMEOUT_MS,
  getMyProfile,
  isEmailVerifiedLocally,
  PASSWORD_CHANGE_TIMEOUT_MS,
  PROFILE_READ_TIMEOUT_MS,
  PROFILE_WRITE_TIMEOUT_MS,
  reloadEmailVerified,
  requestPasswordReset,
  resendVerificationEmail,
  signIn,
  signOut,
  signUp,
  subscribeMyProfile,
} from '../src/modules/auth/auth.service';

jest.mock('firebase/database', () => ({
  ...require('../test-utils/firebaseMocks').databaseMock,
  onValue: require('../test-utils/firebaseMocks').onValueMock,
}));
// Simula o Auth avisando a sessão nova durante a criação da conta.
let mockOnAccountCreated: (() => void) | undefined;
const mockDeleteUser = jest.fn(async () => undefined);
const mockSendPasswordResetEmail = jest.fn(async () => undefined);
const mockSendEmailVerification = jest.fn<Promise<void>, [unknown]>(
  async () => undefined,
);
const mockReload = jest.fn<Promise<void>, [unknown]>(async () => undefined);
const mockCreateUser = jest.fn();
const mockReauthenticate = jest.fn<Promise<void>, [unknown, unknown]>(
  async () => undefined,
);
const mockUpdatePassword = jest.fn<Promise<void>, [unknown, string]>(
  async () => undefined,
);
const mockSignIn = jest.fn<Promise<void>, [string, string]>(
  async () => undefined,
);

jest.mock('firebase/auth', () => ({
  signOut: jest.fn(async () => undefined),
  deleteUser: () => mockDeleteUser(),
  sendPasswordResetEmail: () => mockSendPasswordResetEmail(),
  sendEmailVerification: (user: unknown) => mockSendEmailVerification(user),
  reload: (user: unknown) => mockReload(user),
  EmailAuthProvider: {
    credential: (email: string, password: string) => ({ email, password }),
  },
  reauthenticateWithCredential: (user: unknown, credential: unknown) =>
    mockReauthenticate(user, credential),
  updatePassword: (user: unknown, password: string) =>
    mockUpdatePassword(user, password),
  signInWithEmailAndPassword: (
    _auth: unknown,
    email: string,
    password: string,
  ) => mockSignIn(email, password),
  createUserWithEmailAndPassword: jest.fn(
    async (_auth: unknown, email: string) => {
      mockCreateUser(email);
      const user = { uid: 'nova', email };
      require('../test-utils/firebaseMocks').mockAuth.currentUser = user;
      mockOnAccountCreated?.();
      return { user };
    },
  ),
}));
const mockDeleteExportFiles = jest.fn();
const mockClearPreviewCache = jest.fn();
jest.mock('../src/modules/social/preview-cache', () => ({
  clearPreviewCache: () => mockClearPreviewCache(),
}));
jest.mock('../src/modules/export/export-file.service', () => ({
  deleteExportFiles: () => mockDeleteExportFiles(),
}));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

const ANA = { name: 'Ana', email: 'ana@example.com', createdAt: 1 };
const BIA = { name: 'Bia', email: 'bia@example.com', createdAt: 2 };

describe('getMyProfile', () => {
  beforeEach(async () => {
    await signOut(); // limpa o cache entre os testes
    resetMocks();
    mockData['users/ana'] = ANA;
    mockData['users/bia'] = BIA;
  });

  it('should read the profile from the database only once per session', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };

    expect(await getMyProfile()).toEqual(ANA);
    expect(await getMyProfile()).toEqual(ANA);
    expect(databaseMock.get).toHaveBeenCalledTimes(1);
  });

  it('should not reuse the profile of another user', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };
    await getMyProfile();

    mockAuth.currentUser = { uid: 'bia', email: BIA.email };
    expect(await getMyProfile()).toEqual(BIA);
  });

  it('should read the database again after sign out', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };
    await getMyProfile();
    await signOut();
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };

    await getMyProfile();
    expect(databaseMock.get).toHaveBeenCalledTimes(2);
  });

  it('should not cache a missing profile', async () => {
    mockAuth.currentUser = { uid: 'carla', email: 'carla@example.com' };
    await expect(getMyProfile()).rejects.toThrow(
      'Seu perfil não foi encontrado',
    );

    mockData['users/carla'] = { ...ANA, name: 'Carla' };
    expect((await getMyProfile()).name).toBe('Carla');
  });
});

describe('checkProfile', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
  });

  it('should report a valid profile', async () => {
    mockData['users/ana'] = ANA;
    expect(await checkProfile('ana')).toEqual({
      status: 'valid',
      profile: ANA,
    });
  });

  it('should accept an old name with spaces at the ends', async () => {
    mockData['users/ana'] = { ...ANA, name: ' Ana ' };
    expect((await checkProfile('ana')).status).toBe('valid');
  });

  it('should accept an old name longer than 60 characters', async () => {
    mockData['users/ana'] = { ...ANA, name: 'A'.repeat(61) };
    expect((await checkProfile('ana')).status).toBe('valid');
  });

  it('should report a missing profile', async () => {
    expect(await checkProfile('ana')).toEqual({ status: 'missing' });
  });

  it('should report a profile without createdAt as invalid', async () => {
    mockData['users/ana'] = { name: 'Ana', email: 'ana@example.com' };
    expect(await checkProfile('ana')).toEqual({ status: 'invalid' });
  });

  it('should report a profile with a non-text name as invalid', async () => {
    mockData['users/ana'] = {
      name: 123,
      email: 'ana@example.com',
      createdAt: 1,
    };
    expect(await checkProfile('ana')).toEqual({ status: 'invalid' });
  });

  it('should fail, not report missing, when the read fails', async () => {
    databaseMock.get.mockRejectedValueOnce(new Error('permission_denied'));
    await expect(checkProfile('ana')).rejects.toThrow('permission_denied');
  });

  it('should fail when the read never finishes (offline)', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.get.mockReturnValueOnce(new Promise(() => undefined));
      const check = checkProfile('ana');
      jest.advanceTimersByTime(PROFILE_READ_TIMEOUT_MS);
      await expect(check).rejects.toThrow('tempo limite');
    } finally {
      jest.useRealTimers();
    }
  });

  it('should wait for a sign up when the session opens before the profile is written', async () => {
    let finishWrite = () => {};
    databaseMock.update.mockImplementationOnce(
      () =>
        new Promise<undefined>(
          resolve => (finishWrite = () => resolve(undefined)),
        ),
    );
    let check: Promise<unknown> | undefined;
    // A verificação começa dentro da criação da conta, como o onAuthStateChanged.
    mockOnAccountCreated = () => {
      check = checkProfile('nova');
    };

    const signingUp = signUp({
      name: 'Nova',
      email: 'nova@example.com',
      password: 'abc12345',
    });
    await new Promise<void>(resolve => setImmediate(resolve));
    mockData['users/nova'] = {
      name: 'Nova',
      email: 'nova@example.com',
      createdAt: 3,
    };
    finishWrite();

    await signingUp;
    expect(await check).toMatchObject({ status: 'valid' });
    mockOnAccountCreated = undefined;
  });
});

describe('signUp', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('should undo the account and report a friendly error when the profile write fails', async () => {
    databaseMock.update.mockRejectedValueOnce(new Error('falhou'));

    const signingUp = signUp({
      name: 'Nova',
      email: 'nova@example.com',
      password: 'abc12345',
    });

    await expect(signingUp).rejects.toMatchObject({
      code: 'sign-up-failed',
      message:
        'Não foi possível concluir o cadastro. Tente criar a conta de novo.',
    });
    expect(mockDeleteUser).toHaveBeenCalledTimes(1);
  });
});

describe('signUp profile write (W1, STEP-PRF-01)', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
  });

  it('should write the public profile in the same update as the profile', async () => {
    await signUp({
      name: ' Nova ',
      email: 'nova@example.com',
      password: 'abc12345',
    });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'users/nova': { name: 'Nova', email: 'nova@example.com', createdAt: 0 },
      'userEmails/nova@example,com': 'nova',
      'publicProfiles/nova/name': 'Nova',
      'publicProfiles/nova/updatedAt': 0,
    });
  });
});

describe('signUp password rule (BR-ACS-001)', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
    mockCreateUser.mockClear();
  });

  it('should reject a 7 character password without creating the account', async () => {
    await expect(
      signUp({ name: 'Nova', email: 'nova@example.com', password: 'abc1234' }),
    ).rejects.toMatchObject({
      code: 'validation',
      message: 'A senha precisa ter pelo menos 8 caracteres.',
    });
    expect(mockCreateUser).not.toHaveBeenCalled();
  });

  it('should create the account with an 8 character password', async () => {
    await signUp({
      name: 'Nova',
      email: 'nova@example.com',
      password: 'abc12345',
    });
    expect(mockCreateUser).toHaveBeenCalledWith('nova@example.com');
  });
});

describe('subscribeMyProfile', () => {
  const emit = (value: unknown) => {
    const onData = jest.fn();
    const onError = jest.fn();
    onValueMock.mockImplementationOnce((_query, onSnapshot) => {
      onSnapshot(fakeSnapshot(value));
      return () => undefined;
    });
    subscribeMyProfile('ana', onData, onError);
    return { onData, onError };
  };

  beforeEach(async () => {
    await signOut();
    resetMocks();
  });

  it('should listen to the profile of the signed in user', () => {
    emit(ANA);
    expect(onValueMock).toHaveBeenCalledWith(
      'users/ana',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should deliver a valid profile', () => {
    const { onData, onError } = emit(ANA);
    expect(onData).toHaveBeenCalledWith(ANA);
    expect(onError).not.toHaveBeenCalled();
  });

  it('should deliver every change of the profile', () => {
    const onData = jest.fn();
    onValueMock.mockImplementationOnce((_query, onSnapshot) => {
      onSnapshot(fakeSnapshot(ANA));
      onSnapshot(fakeSnapshot({ ...ANA, name: 'Ana Souza' }));
      return () => undefined;
    });
    subscribeMyProfile('ana', onData, jest.fn());
    expect(onData).toHaveBeenLastCalledWith({ ...ANA, name: 'Ana Souza' });
  });

  it('should report a neutral error when the profile is missing', () => {
    const { onData, onError } = emit(null);
    expect(onData).not.toHaveBeenCalled();
    expect(toUserMessage(onError.mock.calls[0]?.[0])).toBe(
      'Não foi possível carregar seu perfil.',
    );
  });

  it('should report a neutral error when the profile is invalid', () => {
    const { onError } = emit({ name: 'Ana' });
    expect(toUserMessage(onError.mock.calls[0]?.[0])).toBe(
      'Não foi possível carregar seu perfil.',
    );
  });

  it('should pass read errors to the caller', () => {
    const onError = jest.fn();
    const readError = new Error('permission_denied');
    onValueMock.mockImplementationOnce((_query, _onSnapshot, onFailure) => {
      onFailure?.(readError);
      return () => undefined;
    });
    subscribeMyProfile('ana', jest.fn(), onError);
    expect(onError).toHaveBeenCalledWith(readError);
  });
});

describe('signOut (Q-DEL-8 = B)', () => {
  it('should delete the exported data file after signing out', async () => {
    mockDeleteExportFiles.mockClear();
    await signOut();
    expect(mockDeleteExportFiles).toHaveBeenCalledTimes(1);
  });

  it('should keep the file when the sign-out fails', async () => {
    mockDeleteExportFiles.mockClear();
    const { signOut: firebaseSignOut } = jest.requireMock('firebase/auth');
    firebaseSignOut.mockRejectedValueOnce(new Error('network'));

    await expect(signOut()).rejects.toThrow('network');
    expect(mockDeleteExportFiles).not.toHaveBeenCalled();
  });

  it('should clear the post previews kept on the device after signing out (BR-SOC-018)', async () => {
    mockClearPreviewCache.mockClear();
    await signOut();
    expect(mockClearPreviewCache).toHaveBeenCalledTimes(1);
  });
});

describe('signIn', () => {
  beforeEach(() => mockSignIn.mockReset());

  it('should let an old account sign in with a 6 character password (S-ACS-2)', async () => {
    await signIn({ email: 'ana@example.com', password: '123456' });
    expect(mockSignIn).toHaveBeenCalledWith('ana@example.com', '123456');
  });

  // STEP-ACS-03: "Senha atual incorreta." é só da tela Trocar senha (PR #38).
  it.each(['auth/invalid-credential', 'auth/wrong-password'])(
    'should keep the neutral message for a wrong password on %s',
    async code => {
      mockSignIn.mockRejectedValueOnce(new FirebaseError(code, 'x'));

      const failure = await signIn({
        email: 'ana@example.com',
        password: 'errada123',
      }).catch((error: unknown) => error);
      expect(toUserMessage(failure)).toBe('E-mail ou senha incorretos.');
    },
  );
});

describe('requestPasswordReset', () => {
  const authError = (code: string) => Object.assign(new Error(code), { code });

  beforeEach(() => mockSendPasswordResetEmail.mockReset());

  it('should succeed when the email has an account', async () => {
    await expect(
      requestPasswordReset('ana@example.com'),
    ).resolves.toBeUndefined();
    expect(mockSendPasswordResetEmail).toHaveBeenCalledTimes(1);
  });

  it('should succeed when the email has no account, so it is not revealed', async () => {
    mockSendPasswordResetEmail.mockRejectedValueOnce(
      authError('auth/user-not-found'),
    );

    await expect(
      requestPasswordReset('naoexiste@example.com'),
    ).resolves.toBeUndefined();
  });

  it('should keep reporting other errors', async () => {
    mockSendPasswordResetEmail.mockRejectedValueOnce(
      authError('auth/too-many-requests'),
    );

    await expect(requestPasswordReset('ana@example.com')).rejects.toMatchObject(
      { code: 'auth/too-many-requests' },
    );
  });

  it('should reject an invalid email without calling Firebase', async () => {
    await expect(requestPasswordReset('nao-e-email')).rejects.toThrow();
    expect(mockSendPasswordResetEmail).not.toHaveBeenCalled();
  });
});

describe('completeProfile', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'Ana.Souza@Example.com' };
  });

  it('should write the profile, the email index and the public profile in one update (W1)', async () => {
    await completeProfile({ name: '  Ana  ' });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'users/ana': {
        name: 'Ana',
        email: 'Ana.Souza@Example.com',
        createdAt: 0,
      },
      'userEmails/ana,souza@example,com': 'ana',
      'publicProfiles/ana/name': 'Ana',
      'publicProfiles/ana/updatedAt': 0,
    });
  });

  it('should reject an empty name without writing', async () => {
    await expect(completeProfile({ name: '   ' })).rejects.toThrow(
      'Informe seu nome.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should reject a name longer than 60 characters without writing', async () => {
    await expect(completeProfile({ name: 'A'.repeat(61) })).rejects.toThrow(
      'O nome pode ter no máximo 60 caracteres.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should not write when the account has no email', async () => {
    mockAuth.currentUser = { uid: 'ana', email: null };
    await expect(completeProfile({ name: 'Ana' })).rejects.toThrow(
      'Fale com o suporte',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should fill the profile cache so the next read is not needed', async () => {
    await completeProfile({ name: 'Ana' });

    expect((await getMyProfile()).name).toBe('Ana');
    expect(databaseMock.get).not.toHaveBeenCalled();
  });

  it('should fail with the offline message when the write never finishes', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
      const saving = completeProfile({ name: 'Ana' }).catch(
        (error: unknown) => error,
      );
      await Promise.resolve();
      jest.advanceTimersByTime(PROFILE_WRITE_TIMEOUT_MS);

      expect(toUserMessage(await saving)).toBe('Sem conexão com a internet.');
    } finally {
      jest.useRealTimers();
    }
  });

  it('should show a support message when the email index belongs to another account', async () => {
    databaseMock.update.mockRejectedValueOnce(
      Object.assign(new Error('permission_denied'), {
        code: 'PERMISSION_DENIED',
      }),
    );
    await expect(completeProfile({ name: 'Ana' })).rejects.toThrow(
      'Não foi possível concluir o cadastro. Fale com o suporte.',
    );
  });
});

describe('email verification on sign up (BR-ACS-002)', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('should send the verification email after creating the account', async () => {
    await signUp({
      name: 'Nova',
      email: 'nova@example.com',
      password: 'abc12345',
    });
    expect(mockSendEmailVerification).toHaveBeenCalledWith(
      expect.objectContaining({ uid: 'nova' }),
    );
  });

  it('should send the email in Portuguese', async () => {
    await signUp({
      name: 'Nova',
      email: 'nova@example.com',
      password: 'abc12345',
    });
    expect(mockAuth.languageCode).toBe('pt-BR');
  });

  it('should keep the account when the verification email fails', async () => {
    mockSendEmailVerification.mockRejectedValueOnce(new Error('falhou'));

    await expect(
      signUp({ name: 'Nova', email: 'nova@example.com', password: 'abc12345' }),
    ).resolves.toBeUndefined();
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });

  it('should not send the email when the profile write fails', async () => {
    databaseMock.update.mockRejectedValueOnce(new Error('falhou'));

    await expect(
      signUp({ name: 'Nova', email: 'nova@example.com', password: 'abc12345' }),
    ).rejects.toMatchObject({ code: 'sign-up-failed' });
    expect(mockSendEmailVerification).not.toHaveBeenCalled();
  });
});

describe('resendVerificationEmail (FR-ACS-002)', () => {
  beforeEach(() => resetMocks());

  it('should send the email to the signed in user', async () => {
    const user = { uid: 'ana', email: ANA.email };
    mockAuth.currentUser = user;

    await resendVerificationEmail();
    expect(mockSendEmailVerification).toHaveBeenCalledWith(user);
  });

  it('should pass Firebase errors to the caller', async () => {
    mockAuth.currentUser = { uid: 'ana', email: ANA.email };
    const tooMany = new Error('auth/too-many-requests');
    mockSendEmailVerification.mockRejectedValueOnce(tooMany);

    await expect(resendVerificationEmail()).rejects.toBe(tooMany);
  });

  it('should fail when the send never finishes (offline)', async () => {
    jest.useFakeTimers();
    try {
      mockAuth.currentUser = { uid: 'ana', email: ANA.email };
      mockSendEmailVerification.mockReturnValueOnce(
        new Promise(() => undefined),
      );
      const sending = resendVerificationEmail();
      jest.advanceTimersByTime(EMAIL_VERIFICATION_TIMEOUT_MS);
      await expect(sending).rejects.toThrow('tempo limite');
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('isEmailVerifiedLocally', () => {
  beforeEach(() => resetMocks());

  it('should use the saved value of the same account', () => {
    mockAuth.currentUser = {
      uid: 'ana',
      email: ANA.email,
      emailVerified: true,
    };
    expect(isEmailVerifiedLocally('ana')).toBe(true);
  });

  it('should not use the value of another account', () => {
    mockAuth.currentUser = {
      uid: 'bia',
      email: BIA.email,
      emailVerified: true,
    };
    expect(isEmailVerifiedLocally('ana')).toBe(false);
  });
});

describe('reloadEmailVerified (BR-ACS-006)', () => {
  beforeEach(() => resetMocks());

  it('should report a confirmed email after reloading the user', async () => {
    const user = { uid: 'ana', email: ANA.email, emailVerified: false };
    mockAuth.currentUser = user;
    mockReload.mockImplementationOnce(async () => {
      user.emailVerified = true;
    });

    await expect(reloadEmailVerified()).resolves.toBe(true);
    expect(mockReload).toHaveBeenCalledWith(user);
  });

  it('should report an email that is still not confirmed', async () => {
    mockAuth.currentUser = {
      uid: 'ana',
      email: ANA.email,
      emailVerified: false,
    };

    await expect(reloadEmailVerified()).resolves.toBe(false);
  });

  it('should fail when the reload fails', async () => {
    mockAuth.currentUser = {
      uid: 'ana',
      email: ANA.email,
      emailVerified: false,
    };
    mockReload.mockRejectedValueOnce(new Error('auth/network-request-failed'));

    await expect(reloadEmailVerified()).rejects.toThrow(
      'auth/network-request-failed',
    );
  });
});

describe('changePassword (FR-ACS-003)', () => {
  const user = { uid: 'ana', email: ANA.email };
  const input = { currentPassword: 'abc123', newPassword: 'nova12345' };
  const authError = (code: string) => new FirebaseError(code, 'x');

  beforeEach(() => {
    resetMocks();
    mockReauthenticate.mockReset();
    mockUpdatePassword.mockReset();
    mockAuth.currentUser = user;
  });

  it('should reauthenticate with the current password before changing it (BR-ACS-004)', async () => {
    const calls: string[] = [];
    mockReauthenticate.mockImplementationOnce(async () => {
      calls.push('reauthenticate');
    });
    mockUpdatePassword.mockImplementationOnce(async () => {
      calls.push('update');
    });

    await changePassword(input);

    expect(mockReauthenticate).toHaveBeenCalledWith(user, {
      email: ANA.email,
      password: 'abc123',
    });
    expect(mockUpdatePassword).toHaveBeenCalledWith(user, 'nova12345');
    expect(calls).toEqual(['reauthenticate', 'update']);
  });

  it('should keep the session signed in after the change', async () => {
    await changePassword(input);
    expect(mockAuth.currentUser).toBe(user);
  });

  it('should accept an old 7 character current password (BR-ACS-007)', async () => {
    await changePassword({ ...input, currentPassword: 'abc1234' });
    expect(mockUpdatePassword).toHaveBeenCalled();
  });

  it('should reject a new password with less than 8 characters without calling Firebase', async () => {
    await expect(
      changePassword({ ...input, newPassword: 'abc1234' }),
    ).rejects.toThrow('A senha precisa ter pelo menos 8 caracteres.');
    expect(mockReauthenticate).not.toHaveBeenCalled();
  });

  it('should reject a new password equal to the current one without calling Firebase', async () => {
    await expect(
      changePassword({ currentPassword: 'abc12345', newPassword: 'abc12345' }),
    ).rejects.toThrow('A nova senha deve ser diferente da atual.');
    expect(mockReauthenticate).not.toHaveBeenCalled();
  });

  it('should reject an empty current password without calling Firebase', async () => {
    await expect(
      changePassword({ ...input, currentPassword: '' }),
    ).rejects.toThrow('Digite sua senha atual.');
    expect(mockReauthenticate).not.toHaveBeenCalled();
  });

  it.each(['auth/invalid-credential', 'auth/wrong-password'])(
    'should report a wrong current password on %s and not change it',
    async code => {
      mockReauthenticate.mockRejectedValueOnce(authError(code));

      await expect(changePassword(input)).rejects.toMatchObject({
        code: 'wrong-current-password',
        message: 'Senha atual incorreta.',
      });
      expect(mockUpdatePassword).not.toHaveBeenCalled();
    },
  );

  it('should show the offline message when the reauthentication has no connection', async () => {
    mockReauthenticate.mockRejectedValueOnce(
      authError('auth/network-request-failed'),
    );

    const failure = await changePassword(input).catch(
      (error: unknown) => error,
    );
    expect(toUserMessage(failure)).toBe('Sem conexão com a internet.');
    expect(mockUpdatePassword).not.toHaveBeenCalled();
  });

  it('should show the offline message when the reauthentication never finishes', async () => {
    jest.useFakeTimers();
    try {
      mockReauthenticate.mockReturnValueOnce(new Promise(() => undefined));
      const changing = changePassword(input).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(PASSWORD_CHANGE_TIMEOUT_MS);

      expect(toUserMessage(await changing)).toBe('Sem conexão com a internet.');
      expect(mockUpdatePassword).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('should show the too many attempts message (§9)', async () => {
    mockReauthenticate.mockRejectedValueOnce(
      authError('auth/too-many-requests'),
    );

    const failure = await changePassword(input).catch(
      (error: unknown) => error,
    );
    expect(toUserMessage(failure)).toBe(
      'Muitas tentativas. Tente novamente em alguns minutos.',
    );
  });

  it('should report an unconfirmed change when the update never finishes after the reauthentication (BR-ACS-008)', async () => {
    jest.useFakeTimers();
    try {
      mockUpdatePassword.mockReturnValueOnce(new Promise(() => undefined));
      const changing = changePassword(input).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(PASSWORD_CHANGE_TIMEOUT_MS);

      expect(await changing).toMatchObject({
        code: 'password-change-unconfirmed',
        message:
          'Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova.',
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('should report an unconfirmed change when the connection drops during the update (BR-ACS-008)', async () => {
    mockUpdatePassword.mockRejectedValueOnce(
      authError('auth/network-request-failed'),
    );

    await expect(changePassword(input)).rejects.toMatchObject({
      code: 'password-change-unconfirmed',
    });
  });

  it('should show the minimum length message when the server refuses the new password', async () => {
    mockUpdatePassword.mockRejectedValueOnce(authError('auth/weak-password'));

    await expect(changePassword(input)).rejects.toMatchObject({
      code: 'weak-password',
      message: 'A senha precisa ter pelo menos 8 caracteres.',
    });
  });

  it('should pass other update errors to the caller', async () => {
    const tooMany = authError('auth/too-many-requests');
    mockUpdatePassword.mockRejectedValueOnce(tooMany);

    await expect(changePassword(input)).rejects.toBe(tooMany);
  });

  it('should require a signed in user', async () => {
    mockAuth.currentUser = null;

    await expect(changePassword(input)).rejects.toMatchObject({
      code: 'not-authenticated',
    });
    expect(mockReauthenticate).not.toHaveBeenCalled();
  });
});
