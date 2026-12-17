import {
  databaseMock,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { isInBlockedList } from '../src/hooks/useBlockedUsers';
import type { SubscriptionResult } from '../src/hooks/useSubscription';
import type { BlockedUser } from '../src/modules/contacts/contacts.schema';
import {
  BLOCK_TIMEOUT_MS,
  blockedUserDisplayName,
  blockedUserLines,
  chatBlockCopy,
  blockUser,
  buildBlockUpdate,
  subscribeBlockedUsers,
  unblockUser,
} from '../src/modules/contacts/contacts.service';

jest.mock('firebase/database', () => {
  const mocks = require('../test-utils/firebaseMocks');
  return { ...mocks.databaseMock, onValue: mocks.onValueMock };
});
jest.mock('firebase/auth', () => ({}));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

const permissionDenied = () =>
  Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
    code: 'PERMISSION_DENIED',
  });

/** As 7 linhas do W9 de Ana sobre Bia (write-sets). */
const w9 = (name: string, email: string) => ({
  'blocks/ana/bia': { name, email, createdAt: 0 },
  'contacts/ana/bia': null,
  'contacts/bia/ana': null,
  'contactRequests/ana/bia': null,
  'sentRequests/bia/ana': null,
  'contactRequests/bia/ana': null,
  'sentRequests/ana/bia': null,
});

function signInAsAna() {
  resetMocks();
  mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
}

describe('buildBlockUpdate', () => {
  it('should always write the block and delete contacts and requests in both directions', () => {
    expect(
      buildBlockUpdate('ana', {
        id: 'bia',
        name: 'Bia',
        email: 'bia@example.com',
      }),
    ).toEqual(w9('Bia', 'bia@example.com'));
  });
});

describe('blockUser', () => {
  beforeEach(signInAsAna);

  it('should block a contact in one atomic update with the given copy', async () => {
    await blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith(
      '',
      w9('Bia', 'bia@example.com'),
    );
    expect(databaseMock.get).not.toHaveBeenCalled();
  });

  it('should store an empty name and email when the copy has none', async () => {
    await blockUser({ id: 'bia', name: '', email: '' });

    expect(databaseMock.update).toHaveBeenCalledWith('', w9('', ''));
    expect(databaseMock.get).not.toHaveBeenCalled();
  });

  it('should block even when the request vanished before confirming (BR-CON-009)', async () => {
    // Nada em contactRequests: o autor cancelou com a confirmação aberta.
    await blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' });

    expect(databaseMock.update).toHaveBeenCalledWith(
      '',
      w9('Bia', 'bia@example.com'),
    );
  });

  it('should succeed without error when the user was already blocked elsewhere (BR-CON-005)', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      mockData['blocks/ana/bia'] = { name: 'Bia', email: '', createdAt: 1 };
      throw permissionDenied();
    });

    await expect(
      blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' }),
    ).resolves.toBeUndefined();
  });

  it('should keep the denial when the block does not exist after it', async () => {
    const denial = permissionDenied();
    databaseMock.update.mockImplementationOnce(async () => {
      throw denial;
    });

    await expect(
      blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' }),
    ).rejects.toBe(denial);
  });

  it('should rethrow other write errors without re-reading', async () => {
    const error = new Error('network');
    databaseMock.update.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(
      blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' }),
    ).rejects.toBe(error);
    expect(databaseMock.get).not.toHaveBeenCalled();
  });

  it('should give up with a timeout when the server does not answer', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
      const blocking = blockUser({
        id: 'bia',
        name: 'Bia',
        email: 'bia@example.com',
      });
      jest.advanceTimersByTime(BLOCK_TIMEOUT_MS);
      await expect(blocking).rejects.toThrow(
        'A operação passou do tempo limite.',
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('should require a signed-in user', async () => {
    mockAuth.currentUser = null;

    await expect(
      blockUser({ id: 'bia', name: 'Bia', email: 'bia@example.com' }),
    ).rejects.toThrow('Sua sessão expirou. Entre novamente.');
    expect(databaseMock.update).not.toHaveBeenCalled();
  });
});

describe('unblockUser', () => {
  beforeEach(signInAsAna);

  it('should delete only the block, without recreating contact or request (BR-CON-004)', async () => {
    await unblockUser('bia');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'blocks/ana/bia': null,
    });
  });

  it('should give up with a timeout when the server does not answer', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
      const unblocking = unblockUser('bia');
      jest.advanceTimersByTime(BLOCK_TIMEOUT_MS);
      await expect(unblocking).rejects.toThrow(
        'A operação passou do tempo limite.',
      );
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('subscribeBlockedUsers', () => {
  type Row = { key: string; value: unknown };
  const listSnapshot = (rows: Row[]) => ({
    val: () => null,
    forEach: (visit: (child: unknown) => boolean) => {
      rows.forEach(row =>
        visit({ key: row.key, val: () => row.value, ref: row.key }),
      );
    },
  });

  afterEach(() => {
    onValueMock.mockReset();
    onValueMock.mockImplementation(() => () => undefined);
  });

  it('should listen to my blocks, newest first, tie by uid, dropping invalid rows', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    let listenedPath: unknown;
    onValueMock.mockImplementation((path, onData) => {
      listenedPath = path;
      onData(
        listSnapshot([
          {
            key: 'caio',
            value: { name: 'Caio', email: 'c@x.com', createdAt: 1 },
          },
          { key: 'dani', value: { name: '', email: 'd@x.com', createdAt: 5 } },
          {
            key: 'bia',
            value: { name: 'Bia', email: 'b@x.com', createdAt: 5 },
          },
          { key: 'forged', value: { name: 'X' } },
        ]),
      );
      return () => undefined;
    });
    const onData = jest.fn();

    subscribeBlockedUsers('ana', onData, jest.fn());

    expect(listenedPath).toBe('blocks/ana');
    expect(
      onData.mock.calls[0]?.[0].map(
        (blockedUser: BlockedUser) => blockedUser.id,
      ),
    ).toEqual(['bia', 'dani', 'caio']);
    warn.mockRestore();
  });

  it('should deliver an empty list when nobody is blocked', () => {
    onValueMock.mockImplementation((_path, onData) => {
      onData(listSnapshot([]));
      return () => undefined;
    });
    const onData = jest.fn();

    subscribeBlockedUsers('ana', onData, jest.fn());

    expect(onData).toHaveBeenCalledWith([]);
  });
});

describe('blockedUserDisplayName', () => {
  it('should show the copied name', () => {
    expect(blockedUserDisplayName({ name: 'Bia', email: 'b@x.com' })).toBe(
      'Bia',
    );
  });

  it('should show the email when the copy has no name', () => {
    expect(blockedUserDisplayName({ name: '', email: 'b@x.com' })).toBe(
      'b@x.com',
    );
  });

  it('should show a neutral label when the copy has neither', () => {
    expect(blockedUserDisplayName({ name: '', email: '' })).toBe('Contato');
  });
});

describe('chatBlockCopy', () => {
  const contact = { name: 'Bia Contato', email: 'bia@contact.com' };

  it('should prefer the name and email of the conversation summary', () => {
    expect(
      chatBlockCopy({ name: 'Bia', email: 'bia@example.com' }, contact),
    ).toEqual({ name: 'Bia', email: 'bia@example.com' });
  });

  it('should fall back to the contact when the summary has no copy', () => {
    expect(chatBlockCopy({}, contact)).toEqual(contact);
    expect(chatBlockCopy(null, contact)).toEqual(contact);
  });

  it('should be empty, never the neutral "Contato" label, without any source', () => {
    expect(chatBlockCopy(null, undefined)).toEqual({ name: '', email: '' });
  });
});

describe('blockedUserLines', () => {
  it('should show the name with the email below', () => {
    expect(blockedUserLines({ name: 'Bia', email: 'b@x.com' })).toEqual({
      title: 'Bia',
      subtitle: 'b@x.com',
    });
  });

  it('should show the email only once when there is no name', () => {
    expect(blockedUserLines({ name: '', email: 'b@x.com' })).toEqual({
      title: 'b@x.com',
    });
  });

  it('should show only the name when there is no email', () => {
    expect(blockedUserLines({ name: 'Bia', email: '' })).toEqual({
      title: 'Bia',
    });
  });
});

describe('isInBlockedList', () => {
  const retry = jest.fn();
  const ready = (ids: string[]): SubscriptionResult<BlockedUser[]> => ({
    status: 'ready',
    data: ids.map(id => ({ id, name: id, email: '', createdAt: 1 })),
    retry,
  });

  it('should be true when the user is in the loaded list', () => {
    expect(isInBlockedList(ready(['bia']), 'bia')).toBe(true);
  });

  it('should be false when the user is not in the list', () => {
    expect(isInBlockedList(ready(['caio']), 'bia')).toBe(false);
  });

  it('should be false while the list is loading or failed', () => {
    expect(isInBlockedList({ status: 'loading', retry }, 'bia')).toBe(false);
    expect(
      isInBlockedList({ status: 'error', message: 'x', retry }, 'bia'),
    ).toBe(false);
  });
});
