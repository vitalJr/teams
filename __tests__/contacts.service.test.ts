import {
  databaseMock,
  mockAuth,
  mockData,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { signOut } from '../src/modules/auth/auth.service';
import type { ContactRequest } from '../src/modules/contacts/contacts.schema';
import {
  acceptContactRequest,
  isRequestExpired,
  REQUEST_EXPIRY_MS,
  sendContactRequest,
  visibleReceivedRequests,
} from '../src/modules/contacts/contacts.service';

jest.mock(
  'firebase/database',
  () => require('../test-utils/firebaseMocks').databaseMock,
);
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

describe('sendContactRequest', () => {
  beforeEach(async () => {
    await signOut(); // limpa o cache do perfil
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockData['users/ana'] = {
      name: 'Ana',
      email: 'ana@example.com',
      createdAt: 1,
    };
    mockData['userEmails/bia@example,com'] = 'bia';
  });

  it('should send the request when there is no pending request', async () => {
    await sendContactRequest('bia@example.com');

    expect(databaseMock.set).toHaveBeenCalledWith('contactRequests/bia/ana', {
      name: 'Ana',
      email: 'ana@example.com',
      createdAt: 0,
    });
  });

  it('should reject a request when the target already sent one to the user', async () => {
    mockData['contactRequests/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
    );
    expect(databaseMock.set).not.toHaveBeenCalled();
  });

  it('should reject a request to someone who is already a contact', async () => {
    mockData['contacts/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Este usuário já está nos seus contatos.',
    );
  });

  describe('when the rules deny the request', () => {
    const permissionDenied = () =>
      Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });

    it('should explain that the target sent a request at the same time', async () => {
      databaseMock.set.mockImplementationOnce(async () => {
        mockData['contactRequests/ana/bia'] = {
          name: 'Bia',
          email: 'bia@example.com',
          createdAt: 1,
        };
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Este usuário já te enviou um pedido. Veja na aba Pedidos.',
      );
    });

    it('should explain that they became contacts in the meantime', async () => {
      databaseMock.set.mockImplementationOnce(async () => {
        mockData['contacts/ana/bia'] = {
          name: 'Bia',
          email: 'bia@example.com',
          createdAt: 1,
        };
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Este usuário já está nos seus contatos.',
      );
    });

    it('should show a neutral message when the cause cannot be seen', async () => {
      databaseMock.set.mockImplementationOnce(async () => {
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Não foi possível enviar o pedido para este usuário.',
      );
    });

    it('should keep the write error when re-reading the cause fails', async () => {
      const writeError = permissionDenied();
      databaseMock.set.mockImplementationOnce(async () => {
        throw writeError;
      });
      const realGet = databaseMock.get.getMockImplementation();
      databaseMock.get.mockImplementation(async (path: string) => {
        if (databaseMock.set.mock.calls.length > 0) {
          throw new Error('offline');
        }
        return {
          val: () => mockData[path] ?? null,
          exists: () => mockData[path] !== undefined,
        };
      });

      try {
        await expect(sendContactRequest('bia@example.com')).rejects.toBe(
          writeError,
        );
      } finally {
        databaseMock.get.mockImplementation(realGet);
      }
    });
  });

  it('should rethrow other write errors without re-reading', async () => {
    const error = new Error('network');
    databaseMock.set.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(sendContactRequest('bia@example.com')).rejects.toBe(error);
    expect(databaseMock.get).toHaveBeenCalledTimes(4);
  });
});

describe('acceptContactRequest', () => {
  beforeEach(async () => {
    await signOut(); // limpa o cache do perfil
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockData['users/ana'] = {
      name: 'Ana',
      email: 'ana@example.com',
      createdAt: 1,
    };
  });

  it('should create both contacts and consume the request in one atomic update', async () => {
    await acceptContactRequest({
      id: 'bia',
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'contacts/ana/bia': {
        name: 'Bia',
        email: 'bia@example.com',
        createdAt: 0,
      },
      'contacts/bia/ana': {
        name: 'Ana',
        email: 'ana@example.com',
        createdAt: 0,
      },
      'contactRequests/ana/bia': null,
    });
    expect(databaseMock.set).not.toHaveBeenCalled();
    expect(databaseMock.remove).not.toHaveBeenCalled();
  });
});

const NOW = Date.UTC(2026, 11, 11, 12, 0);
const DAY = 24 * 60 * 60 * 1000;

function request(id: string, createdAt: number): ContactRequest {
  return { id, name: id, email: `${id}@example.com`, createdAt };
}

describe('isRequestExpired', () => {
  it('should keep a request sent less than 30 days ago', () => {
    expect(
      isRequestExpired(request('ana', NOW - REQUEST_EXPIRY_MS + 1), NOW),
    ).toBe(false);
  });

  it('should expire a request sent exactly 30 days ago', () => {
    expect(isRequestExpired(request('ana', NOW - REQUEST_EXPIRY_MS), NOW)).toBe(
      true,
    );
  });
});

describe('visibleReceivedRequests', () => {
  it('should list the requests from newest to oldest', () => {
    const requests = [
      request('old', NOW - 3 * DAY),
      request('new', NOW - 1000),
      request('mid', NOW - DAY),
    ];

    expect(visibleReceivedRequests(requests, NOW).map(r => r.id)).toEqual([
      'new',
      'mid',
      'old',
    ]);
  });

  it('should count 4 pending requests', () => {
    const requests = ['a', 'b', 'c', 'd'].map((id, i) =>
      request(id, NOW - i * DAY),
    );

    expect(visibleReceivedRequests(requests, NOW)).toHaveLength(4);
  });

  it('should not count an expired request', () => {
    const requests = [
      request('fresh', NOW - DAY),
      request('expired', NOW - 31 * DAY),
    ];

    expect(visibleReceivedRequests(requests, NOW).map(r => r.id)).toEqual([
      'fresh',
    ]);
  });

  it('should not count an accepted request, which leaves the list', () => {
    const pending = ['a', 'b', 'c', 'd'].map(id => request(id, NOW - DAY));
    const afterAccept = pending.filter(r => r.id !== 'b');

    expect(visibleReceivedRequests(afterAccept, NOW)).toHaveLength(3);
  });

  it('should be empty when there are no requests', () => {
    expect(visibleReceivedRequests([], NOW)).toEqual([]);
  });

  it('should order requests with the same date by id', () => {
    const requests = [request('b', NOW), request('a', NOW)];

    expect(visibleReceivedRequests(requests, NOW).map(r => r.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('should not change the original list', () => {
    const requests = [request('old', NOW - DAY), request('new', NOW)];

    visibleReceivedRequests(requests, NOW);

    expect(requests.map(r => r.id)).toEqual(['old', 'new']);
  });
});
