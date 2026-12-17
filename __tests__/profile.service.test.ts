import {
  databaseMock,
  fakeSnapshot,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { toUserMessage } from '../src/lib/errors';
import {
  checkProfile,
  getMyProfile,
  signOut,
} from '../src/modules/auth/auth.service';
import {
  ensurePublicProfile,
  NAME_SAVE_TIMEOUT_MS,
  subscribePublicName,
  updateMyName,
} from '../src/modules/profile/profile.service';

jest.mock('firebase/database', () => ({
  ...require('../test-utils/firebaseMocks').databaseMock,
  onValue: require('../test-utils/firebaseMocks').onValueMock,
}));
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

const ANA = { uid: 'ana', email: 'ana@example.com' };

const W2_FOR = (name: string) => ({
  'users/ana/name': name,
  'publicProfiles/ana/name': name,
  'publicProfiles/ana/updatedAt': 0,
  'userEmails/ana@example,com': 'ana',
});

beforeEach(async () => {
  await signOut(); // limpa o cache do perfil
  resetMocks();
  mockAuth.currentUser = ANA;
});

describe('updateMyName (FR-PRF-001, W2)', () => {
  it('should save the name without the spaces at the ends in one update', async () => {
    await updateMyName({ name: '  Ana Souza ' });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', W2_FOR('Ana Souza'));
  });

  it.each([
    ['', 'Informe seu nome.'],
    ['   ', 'Informe seu nome.'],
    ['A'.repeat(61), 'O nome pode ter no máximo 60 caracteres.'],
  ])('should reject the name "%s" without writing', async (name, message) => {
    await expect(updateMyName({ name })).rejects.toThrow(message);
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should accept a 60 character name', async () => {
    await updateMyName({ name: 'A'.repeat(60) });
    expect(databaseMock.update).toHaveBeenCalled();
  });

  it('should update the cached profile so the next sends copy the new name', async () => {
    mockData['users/ana'] = { name: 'Ana', email: ANA.email, createdAt: 1 };
    await checkProfile('ana');

    await updateMyName({ name: 'Ana Souza' });

    expect((await getMyProfile()).name).toBe('Ana Souza');
  });

  it('should report an unconfirmed change when the write does not finish in 10 s (BR-PRF-008)', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
      const saving = updateMyName({ name: 'Ana Souza' }).catch(
        (error: unknown) => error,
      );
      await jest.advanceTimersByTimeAsync(NAME_SAVE_TIMEOUT_MS);

      expect(await saving).toMatchObject({
        code: 'name-change-unconfirmed',
        message:
          'Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo.',
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('should show a generic error when the rules deny the write, without the reason', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    databaseMock.update.mockRejectedValueOnce(
      Object.assign(new Error('PERMISSION_DENIED'), {
        code: 'PERMISSION_DENIED',
      }),
    );

    const failure = await updateMyName({ name: 'Ana Souza' }).catch(
      (error: unknown) => error,
    );
    expect(toUserMessage(failure)).toBe(
      'Ocorreu um erro inesperado. Tente novamente.',
    );
    spy.mockRestore();
  });

  it('should require a signed in user', async () => {
    mockAuth.currentUser = null;
    await expect(updateMyName({ name: 'Ana' })).rejects.toMatchObject({
      code: 'not-authenticated',
    });
  });
});

describe('ensurePublicProfile (W1b, BR-PRF-009)', () => {
  beforeEach(() => {
    mockData['users/ana/name'] = 'Ana';
  });

  it('should do nothing when the public profile already exists', async () => {
    mockData['publicProfiles/ana'] = { name: 'Ana', updatedAt: 1 };

    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should create it with the W2 map from the stored name', async () => {
    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.update).toHaveBeenCalledWith('', W2_FOR('Ana'));
  });

  it('should remove the spaces at the ends of an old stored name', async () => {
    mockData['users/ana/name'] = '  Ana ';
    await ensurePublicProfile('ana', '  Ana ');
    expect(databaseMock.update).toHaveBeenCalledWith('', W2_FOR('Ana'));
  });

  it.each(['', '   ', 'A'.repeat(61)])(
    'should not create it for the invalid stored name "%s"',
    async storedName => {
      await ensurePublicProfile('ana', storedName);
      expect(databaseMock.update).not.toHaveBeenCalled();
    },
  );

  it('should not write for an account without email', async () => {
    mockAuth.currentUser = { uid: 'ana', email: null };
    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should fail, without writing, when the read fails', async () => {
    databaseMock.get.mockRejectedValueOnce(new Error('offline'));
    await expect(ensurePublicProfile('ana', 'Ana')).rejects.toThrow('offline');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should not write the name of a checked account onto another signed in account', async () => {
    mockAuth.currentUser = { uid: 'bia', email: 'bia@example.com' };

    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.get).not.toHaveBeenCalled();
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should not write when the account changed while reading', async () => {
    databaseMock.get.mockImplementationOnce(async () => {
      mockAuth.currentUser = { uid: 'bia', email: 'bia@example.com' };
      return { val: () => null, exists: () => false };
    });

    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should not undo a rename saved while it was reading', async () => {
    mockData['users/ana/name'] = 'Ana Souza';

    await ensurePublicProfile('ana', 'Ana');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });
});

describe('subscribePublicName (A4)', () => {
  const listen = () => {
    const onName = jest.fn();
    const onError = jest.fn();
    subscribePublicName('bia', onName, onError);
    const [path, emit, fail] = onValueMock.mock.calls[0] ?? [];
    if (emit === undefined) {
      throw new Error('onValue não foi chamado');
    }
    return { path, emit, fail, onName, onError };
  };

  it('should listen to the public profile of the person', () => {
    expect(listen().path).toBe('publicProfiles/bia');
  });

  it('should deliver the name of a valid profile', () => {
    const { emit, onName } = listen();
    emit(fakeSnapshot({ name: 'Bia Lima', updatedAt: 1 }));
    expect(onName).toHaveBeenCalledWith('Bia Lima');
  });

  it.each([null, { name: '', updatedAt: 1 }, { name: 'Bia' }])(
    'should deliver null for a missing or invalid profile (%p)',
    value => {
      const { emit, onName } = listen();
      emit(fakeSnapshot(value));
      expect(onName).toHaveBeenCalledWith(null);
    },
  );

  it('should pass a denied read to the caller', () => {
    const { fail, onError } = listen();
    const denied = new Error('permission_denied');
    fail?.(denied);
    expect(onError).toHaveBeenCalledWith(denied);
  });
});
