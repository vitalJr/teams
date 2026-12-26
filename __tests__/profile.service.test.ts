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
  PHOTO_SAVE_TIMEOUT_MS,
  saveProfileChanges,
  subscribePublicPerson,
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

/** Grupos já lidos pela tela (nenhum): a gravação do nome começa na hora. */
const NO_GROUPS: string[] = [];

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

  it('should copy the new name into the active groups the screen already read', async () => {
    await updateMyName({ name: 'Ana Souza' }, ['G1', 'G2']);

    expect(databaseMock.update).toHaveBeenCalledWith('', {
      ...W2_FOR('Ana Souza'),
      'chatMembers/G1/ana/name': 'Ana Souza',
      'chatMembers/G2/ana/name': 'Ana Souza',
    });
  });

  it('should read the active groups itself when the screen has not read them', async () => {
    mockData['conversations/ana'] = { G1: { name: 'Projeto' }, ana_bia: {} };
    mockData['chatMembers/G1/ana'] = { role: 'member', joinedAt: 1 };

    await updateMyName({ name: 'Ana Souza' });

    expect(databaseMock.update).toHaveBeenCalledWith('', {
      ...W2_FOR('Ana Souza'),
      'chatMembers/G1/ana/name': 'Ana Souza',
    });
  });

  it('should save the name without copies when the groups cannot be read', async () => {
    databaseMock.get.mockRejectedValueOnce(new Error('Client is offline.'));

    await updateMyName({ name: 'Ana Souza' });

    expect(databaseMock.update).toHaveBeenCalledWith('', W2_FOR('Ana Souza'));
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

describe('subscribePublicPerson (A4)', () => {
  const listen = () => {
    const onName = jest.fn();
    const onError = jest.fn();
    subscribePublicPerson('bia', onName, onError);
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
    expect(onName).toHaveBeenCalledWith({ name: 'Bia Lima', photo: undefined });
  });

  it('should deliver a valid photo (STEP-PRF-02)', () => {
    const { emit, onName } = listen();
    const photo = 'data:image/jpeg;base64,AAAA';
    emit(fakeSnapshot({ name: 'Bia', photo, updatedAt: 1 }));
    expect(onName).toHaveBeenCalledWith({ name: 'Bia', photo });
  });

  it('should keep the name and drop a photo out of the format', () => {
    const { emit, onName } = listen();
    emit(
      fakeSnapshot({
        name: 'Bia',
        photo: 'data:image/png;base64,AAAA',
        updatedAt: 1,
      }),
    );
    expect(onName).toHaveBeenCalledWith({ name: 'Bia', photo: undefined });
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

const PHOTO = 'data:image/jpeg;base64,AAAA';
const W2F_FOR = (photo: string | null) => ({
  'publicProfiles/ana/photo': photo,
  'publicProfiles/ana/updatedAt': 0,
});
const denied = () =>
  Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' });

describe('saveProfileChanges, photo only with the profile confirmed (W2f)', () => {
  const savePhoto = (
    photo: { kind: 'set'; photo: string } | { kind: 'remove' },
  ) => saveProfileChanges({ photo, isPublicProfileConfirmed: true });

  it('should write the photo with its own update', async () => {
    await expect(savePhoto({ kind: 'set', photo: PHOTO })).resolves.toEqual({
      name: undefined,
      photo: { status: 'saved' },
    });
    expect(databaseMock.update).toHaveBeenCalledWith('', W2F_FOR(PHOTO));
  });

  it('should remove the photo', async () => {
    await savePhoto({ kind: 'remove' });
    expect(databaseMock.update).toHaveBeenCalledWith('', W2F_FOR(null));
  });

  it('should not write a photo out of the format', async () => {
    const result = await savePhoto({
      kind: 'set',
      photo: 'data:image/png;base64,AAAA',
    });
    expect(result.photo).toEqual({
      status: 'failed',
      message: 'Não foi possível usar esta imagem. Escolha outra.',
    });
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should report an unconfirmed write after 10 s', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
      const saving = savePhoto({ kind: 'set', photo: PHOTO });
      await jest.advanceTimersByTimeAsync(PHOTO_SAVE_TIMEOUT_MS);
      expect((await saving).photo).toEqual({ status: 'unconfirmed' });
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('saveProfileChanges (BR-PRF-010)', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('should send the name first and then the photo, without waiting', async () => {
    let finishName: () => void = () => undefined;
    databaseMock.update.mockImplementationOnce(
      () =>
        new Promise<undefined>(resolve => {
          finishName = () => resolve(undefined);
        }),
    );

    const saving = saveProfileChanges({
      name: 'Ana Lima',
      photo: { kind: 'set', photo: PHOTO },
      isPublicProfileConfirmed: true,
      activeGroupIds: NO_GROUPS,
    });

    // As duas gravações já começaram, mesmo com o nome ainda pendente.
    expect(databaseMock.update).toHaveBeenNthCalledWith(
      1,
      '',
      W2_FOR('Ana Lima'),
    );
    expect(databaseMock.update).toHaveBeenNthCalledWith(2, '', W2F_FOR(PHOTO));
    finishName();
    await expect(saving).resolves.toEqual({
      name: { status: 'saved' },
      photo: { status: 'saved' },
    });
  });

  it('should keep the name saved when the photo fails', async () => {
    databaseMock.update
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(denied());

    const result = await saveProfileChanges({
      name: 'Ana Lima',
      photo: { kind: 'set', photo: PHOTO },
      isPublicProfileConfirmed: true,
      activeGroupIds: NO_GROUPS,
    });
    expect(result.name).toEqual({ status: 'saved' });
    expect(result.photo?.status).toBe('failed');
  });

  it('should keep the photo saved when the name fails', async () => {
    databaseMock.update
      .mockRejectedValueOnce(denied())
      .mockResolvedValueOnce(undefined);

    const result = await saveProfileChanges({
      name: 'Ana Lima',
      photo: { kind: 'remove' },
      isPublicProfileConfirmed: true,
      activeGroupIds: NO_GROUPS,
    });
    expect(result.name?.status).toBe('failed');
    expect(result.photo).toEqual({ status: 'saved' });
  });

  it('should report each part as unconfirmed after 10 s', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockReturnValue(new Promise(() => undefined));
      const saving = saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: true,
        activeGroupIds: NO_GROUPS,
      });
      await jest.advanceTimersByTimeAsync(NAME_SAVE_TIMEOUT_MS);
      await expect(saving).resolves.toEqual({
        name: { status: 'unconfirmed' },
        photo: { status: 'unconfirmed' },
      });
    } finally {
      databaseMock.update.mockReset();
      databaseMock.update.mockImplementation(async () => undefined);
      jest.useRealTimers();
    }
  });

  it('should send only the pending part', async () => {
    await saveProfileChanges({
      photo: { kind: 'set', photo: PHOTO },
      isPublicProfileConfirmed: true,
      activeGroupIds: NO_GROUPS,
    });
    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', W2F_FOR(PHOTO));
  });

  describe('without the public profile yet (write-sets W2f)', () => {
    it('should send the photo only after the name created the profile', async () => {
      let finishName: () => void = () => undefined;
      databaseMock.update.mockImplementationOnce(
        () =>
          new Promise<undefined>(resolve => {
            finishName = () => resolve(undefined);
          }),
      );

      const saving = saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
      finishName();
      await expect(saving).resolves.toEqual({
        name: { status: 'saved' },
        photo: { status: 'saved' },
      });
      expect(databaseMock.update).toHaveBeenLastCalledWith('', W2F_FOR(PHOTO));
    });

    it('should keep the photo pending when the name fails', async () => {
      databaseMock.update.mockRejectedValueOnce(denied());

      const result = await saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });
      expect(result.photo?.status).toBe('failed');
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
    });

    it('should not send the photo when another account signed in during the name save', async () => {
      databaseMock.update.mockImplementationOnce(async () => {
        mockAuth.currentUser = { uid: 'bia', email: 'bia@example.com' };
      });

      const result = await saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo?.status).toBe('failed');
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
    });

    it('should keep one 10 s limit for the wait and the photo write together', async () => {
      jest.useFakeTimers();
      try {
        let finishName: () => void = () => undefined;
        databaseMock.update
          .mockImplementationOnce(
            () =>
              new Promise<undefined>(resolve => {
                finishName = () => resolve(undefined);
              }),
          )
          .mockReturnValueOnce(new Promise(() => undefined));
        const saving = saveProfileChanges({
          name: 'Ana Lima',
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });
        await jest.advanceTimersByTimeAsync(9000);
        finishName();
        await jest.advanceTimersByTimeAsync(1000);
        await expect(saving).resolves.toEqual({
          name: { status: 'saved' },
          photo: { status: 'unconfirmed' },
        });
      } finally {
        databaseMock.update.mockReset();
        databaseMock.update.mockImplementation(async () => undefined);
        jest.useRealTimers();
      }
    });
  });

  describe('name and photo while the own profile listener has not loaded', () => {
    it('should send the photo at once when the profile already exists', async () => {
      mockData['publicProfiles/ana'] = { name: 'Ana', updatedAt: 1 };
      databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
      jest.useFakeTimers();
      try {
        const saving = saveProfileChanges({
          name: 'Ana Lima',
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });
        // O nome ainda não terminou e a foto já foi enviada.
        await jest.advanceTimersByTimeAsync(0);
        expect(databaseMock.update).toHaveBeenLastCalledWith(
          '',
          W2F_FOR(PHOTO),
        );
        await jest.advanceTimersByTimeAsync(NAME_SAVE_TIMEOUT_MS);
        await expect(saving).resolves.toEqual({
          name: { status: 'unconfirmed' },
          photo: { status: 'saved' },
        });
      } finally {
        jest.useRealTimers();
      }
    });

    it('should save the photo even when the name fails', async () => {
      mockData['publicProfiles/ana'] = { name: 'Ana', updatedAt: 1 };
      databaseMock.update.mockRejectedValueOnce(denied());

      const result = await saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'remove' },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.name?.status).toBe('failed');
      expect(result.photo).toEqual({ status: 'saved' });
      expect(databaseMock.update).toHaveBeenLastCalledWith('', W2F_FOR(null));
    });

    it('should wait for the name when the profile does not exist', async () => {
      databaseMock.update.mockRejectedValueOnce(denied());

      const result = await saveProfileChanges({
        name: 'Ana Lima',
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(databaseMock.get).toHaveBeenCalledWith('publicProfiles/ana');
      expect(result.photo?.status).toBe('failed');
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('photo only, without the public profile confirmed (W2f-c)', () => {
    const W2FC_FOR = (name: string, photo: string | null) => ({
      'publicProfiles/ana/name': name,
      'publicProfiles/ana/updatedAt': 0,
      'publicProfiles/ana/photo': photo,
    });

    it('should create the public profile with the stored name and the photo in one update', async () => {
      mockData['users/ana/name'] = 'Ana';

      const result = await saveProfileChanges({
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo).toEqual({ status: 'saved' });
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
      expect(databaseMock.update).toHaveBeenCalledWith(
        '',
        W2FC_FOR('Ana', PHOTO),
      );
    });

    it('should re-read the stored name right before writing', async () => {
      mockData['users/ana/name'] = 'Ana Lima';

      await saveProfileChanges({
        photo: { kind: 'remove' },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(databaseMock.get).toHaveBeenCalledWith('users/ana/name');
      expect(databaseMock.update).toHaveBeenCalledWith(
        '',
        W2FC_FOR('Ana Lima', null),
      );
    });

    it('should use the same write while the own profile listener has not loaded', async () => {
      // O perfil já existe, mas a tela ainda não sabe: o nome é o mesmo.
      mockData['publicProfiles/ana'] = { name: 'Ana', updatedAt: 1 };
      mockData['users/ana/name'] = 'Ana';

      const result = await saveProfileChanges({
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo).toEqual({ status: 'saved' });
      expect(databaseMock.update).toHaveBeenCalledWith(
        '',
        W2FC_FOR('Ana', PHOTO),
      );
    });

    it.each([
      ['empty', ''],
      ['too long', 'A'.repeat(61)],
      ['with spaces at the ends', ' Ana '],
      ['missing', undefined],
    ])(
      'should write nothing and fail the photo when the stored name is %s',
      async (_case, storedName) => {
        if (storedName !== undefined) {
          mockData['users/ana/name'] = storedName;
        }

        const result = await saveProfileChanges({
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });

        expect(result.photo).toEqual({
          status: 'failed',
          message: 'Não foi possível salvar a foto. Tente novamente.',
        });
        expect(databaseMock.update).not.toHaveBeenCalled();
      },
    );

    it('should write nothing when another account signed in since the tap', async () => {
      mockData['users/ana/name'] = 'Ana';
      databaseMock.get.mockImplementationOnce(async (path: string) => {
        mockAuth.currentUser = { uid: 'bia', email: 'bia@example.com' };
        return { val: () => mockData[path] ?? null, exists: () => true };
      });

      const result = await saveProfileChanges({
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo?.status).toBe('failed');
      expect(databaseMock.update).not.toHaveBeenCalled();
    });

    it('should write nothing when signed out at the tap', async () => {
      mockAuth.currentUser = null;

      const result = await saveProfileChanges({
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo?.status).toBe('failed');
      expect(databaseMock.get).not.toHaveBeenCalled();
      expect(databaseMock.update).not.toHaveBeenCalled();
    });

    it('should fail the photo when the rules deny it (name changed elsewhere)', async () => {
      mockData['users/ana/name'] = 'Ana';
      databaseMock.update.mockRejectedValueOnce(denied());

      const result = await saveProfileChanges({
        photo: { kind: 'set', photo: PHOTO },
        isPublicProfileConfirmed: false,
        activeGroupIds: NO_GROUPS,
      });

      expect(result.photo?.status).toBe('failed');
    });

    it('should report the photo as unconfirmed after 10 s', async () => {
      mockData['users/ana/name'] = 'Ana';
      jest.useFakeTimers();
      try {
        databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
        const saving = saveProfileChanges({
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });
        await jest.advanceTimersByTimeAsync(PHOTO_SAVE_TIMEOUT_MS);
        await expect(saving).resolves.toEqual({
          name: undefined,
          photo: { status: 'unconfirmed' },
        });
      } finally {
        jest.useRealTimers();
      }
    });

    it('should fail without writing when the name read does not answer in 10 s', async () => {
      jest.useFakeTimers();
      try {
        databaseMock.get.mockReturnValueOnce(new Promise(() => undefined));
        const saving = saveProfileChanges({
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });
        await jest.advanceTimersByTimeAsync(PHOTO_SAVE_TIMEOUT_MS);
        expect((await saving).photo?.status).toBe('failed');
        expect(databaseMock.update).not.toHaveBeenCalled();
      } finally {
        jest.useRealTimers();
      }
    });

    it('should count the name read inside the same 10 s limit', async () => {
      mockData['users/ana/name'] = 'Ana';
      jest.useFakeTimers();
      try {
        databaseMock.get.mockImplementationOnce(
          (path: string) =>
            new Promise(resolve =>
              setTimeout(
                () =>
                  resolve({
                    val: () => mockData[path] ?? null,
                    exists: () => true,
                  }),
                6000,
              ),
            ),
        );
        databaseMock.update.mockReturnValueOnce(new Promise(() => undefined));
        const saving = saveProfileChanges({
          photo: { kind: 'set', photo: PHOTO },
          isPublicProfileConfirmed: false,
          activeGroupIds: NO_GROUPS,
        });
        await jest.advanceTimersByTimeAsync(PHOTO_SAVE_TIMEOUT_MS);
        expect((await saving).photo).toEqual({ status: 'unconfirmed' });
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
