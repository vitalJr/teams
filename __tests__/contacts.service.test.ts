import {
  databaseMock,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { getMyProfile, signOut } from '../src/modules/auth/auth.service';

const getMyProfileName = async () => (await getMyProfile()).name;
import type {
  ContactRequest,
  SentRequest,
} from '../src/modules/contacts/contacts.schema';
import {
  acceptContactRequest,
  cancelSentRequest,
  declineContactRequest,
  REMOVE_CONTACT_TIMEOUT_MS,
  removeContact,
  sendContactRequest,
  sentRequestDisplayName,
  sortNewestFirst,
  subscribeSentRequests,
} from '../src/modules/contacts/contacts.service';

jest.mock('firebase/database', () => {
  const mocks = require('../test-utils/firebaseMocks');
  return { ...mocks.databaseMock, onValue: mocks.onValueMock };
});
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

const NOT_PENDING_MESSAGE = 'Este pedido não está mais pendente.';

const permissionDenied = () =>
  Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
    code: 'PERMISSION_DENIED',
  });

/** Ana está logada, com perfil completo. */
async function signInAsAna() {
  await signOut(); // limpa o cache do perfil
  resetMocks();
  mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  mockData['users/ana'] = {
    name: 'Ana',
    email: 'ana@example.com',
    createdAt: 1,
  };
}

describe('sendContactRequest', () => {
  beforeEach(async () => {
    await signInAsAna();
    mockData['userEmails/bia@example,com'] = 'bia';
  });

  it('should write the received and the sent request in one atomic update', async () => {
    await sendContactRequest(' bia@example.com ');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'contactRequests/bia/ana': {
        name: 'Ana',
        email: 'ana@example.com',
        createdAt: 0,
      },
      'sentRequests/ana/bia': { email: 'bia@example.com', createdAt: 0 },
    });
    expect(databaseMock.set).not.toHaveBeenCalled();
  });

  it('should reject a request to the user themselves', async () => {
    await expect(sendContactRequest('ana@example.com')).rejects.toThrow(
      'Não é possível enviar um pedido para si mesmo.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should reject an email that is not registered', async () => {
    await expect(sendContactRequest('caio@example.com')).rejects.toThrow(
      'Este usuário não está cadastrado na plataforma.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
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
    expect(databaseMock.update).not.toHaveBeenCalled();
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

  it('should reject a duplicate request without touching the original one', async () => {
    mockData['sentRequests/ana/bia'] = {
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Você já enviou um pedido para esta pessoa.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should tell the blocker to unblock first and write nothing (BR-CON-008)', async () => {
    mockData['blocks/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };

    await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
      'Você bloqueou esta pessoa. Desbloqueie para enviar um pedido.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should allow sending again right after a decline removed the request', async () => {
    // A recusa apagou os dois lados: nada sobra em sentRequests/ana/bia.
    await sendContactRequest('bia@example.com');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
  });

  describe('when the rules deny the request', () => {
    it('should explain that the target sent a request at the same time', async () => {
      databaseMock.update.mockImplementationOnce(async () => {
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
      databaseMock.update.mockImplementationOnce(async () => {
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

    it('should explain that the same request was sent from another device', async () => {
      databaseMock.update.mockImplementationOnce(async () => {
        mockData['sentRequests/ana/bia'] = {
          email: 'bia@example.com',
          createdAt: 1,
        };
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Você já enviou um pedido para esta pessoa.',
      );
    });

    it('should show the neutral message when the target blocked the user (S-CON-1)', async () => {
      databaseMock.update.mockImplementationOnce(async () => {
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Não é possível enviar um pedido para esta pessoa agora.',
      );
    });

    it('should explain that the user blocked the target in the meantime (BR-CON-008)', async () => {
      databaseMock.update.mockImplementationOnce(async () => {
        mockData['blocks/ana/bia'] = {
          name: 'Bia',
          email: 'bia@example.com',
          createdAt: 1,
        };
        throw permissionDenied();
      });

      await expect(sendContactRequest('bia@example.com')).rejects.toThrow(
        'Você bloqueou esta pessoa. Desbloqueie para enviar um pedido.',
      );
    });

    it('should keep the write error when re-reading the cause fails', async () => {
      const writeError = permissionDenied();
      databaseMock.update.mockImplementationOnce(async () => {
        throw writeError;
      });
      const realGet = databaseMock.get.getMockImplementation();
      databaseMock.get.mockImplementation(async (path: string) => {
        // A releitura do meu nome (W2) funciona; a da causa falha.
        if (databaseMock.update.mock.calls.length > 0 && path !== 'users/ana') {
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
    databaseMock.update.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(sendContactRequest('bia@example.com')).rejects.toBe(error);
    // userEmails, o perfil e as quatro checagens: nenhuma releitura depois do erro.
    expect(databaseMock.get).toHaveBeenCalledTimes(6);
  });
});

const biaRequest: ContactRequest = {
  id: 'bia',
  name: 'Bia',
  email: 'bia@example.com',
  createdAt: 1,
};

describe('acceptContactRequest', () => {
  beforeEach(signInAsAna);

  it('should create both contacts and delete both sides of the request in one atomic update', async () => {
    await acceptContactRequest(biaRequest);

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
      'sentRequests/bia/ana': null,
    });
    expect(databaseMock.set).not.toHaveBeenCalled();
    expect(databaseMock.remove).not.toHaveBeenCalled();
  });

  it('should accept a request older than 30 days', async () => {
    await acceptContactRequest({ ...biaRequest, createdAt: 0 });

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
  });

  it('should say the request is no longer pending when the sender cancelled it first', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      throw permissionDenied();
    });

    await expect(acceptContactRequest(biaRequest)).rejects.toThrow(
      NOT_PENDING_MESSAGE,
    );
  });

  it('should keep the denial when the request is still pending', async () => {
    mockData['contactRequests/ana/bia'] = { ...biaRequest };
    const writeError = permissionDenied();
    databaseMock.update.mockImplementationOnce(async () => {
      throw writeError;
    });

    await expect(acceptContactRequest(biaRequest)).rejects.toBe(writeError);
  });
});

describe('declineContactRequest', () => {
  beforeEach(async () => {
    await signInAsAna();
    mockData['contactRequests/ana/bia'] = { ...biaRequest };
  });

  it('should say the request is no longer pending when the sender already cancelled it', async () => {
    delete mockData['contactRequests/ana/bia'];

    await expect(declineContactRequest('bia')).rejects.toThrow(
      NOT_PENDING_MESSAGE,
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should delete the received and the sender sent request in one atomic update', async () => {
    await declineContactRequest('bia');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'contactRequests/ana/bia': null,
      'sentRequests/bia/ana': null,
    });
    expect(databaseMock.remove).not.toHaveBeenCalled();
  });
});

describe('cancelSentRequest', () => {
  beforeEach(async () => {
    await signInAsAna();
    mockData['sentRequests/ana/bia'] = {
      email: 'bia@example.com',
      createdAt: 1,
    };
  });

  it('should delete the sent and the target received request in one atomic update', async () => {
    await cancelSentRequest('bia');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'contactRequests/bia/ana': null,
      'sentRequests/ana/bia': null,
    });
  });

  it('should say the request is no longer pending when it was accepted or declined', async () => {
    delete mockData['sentRequests/ana/bia'];

    await expect(cancelSentRequest('bia')).rejects.toThrow(NOT_PENDING_MESSAGE);
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should say the request is no longer pending when it changes during the write', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      delete mockData['sentRequests/ana/bia'];
      throw permissionDenied();
    });

    await expect(cancelSentRequest('bia')).rejects.toThrow(NOT_PENDING_MESSAGE);
  });

  it('should say the request is no longer pending when it was accepted during the write', async () => {
    // O aceite apagou o par antes: o update só apaga o que já não existe.
    databaseMock.update.mockImplementationOnce(async () => {
      mockData['contacts/ana/bia'] = {
        name: 'Bia',
        email: 'bia@example.com',
        createdAt: 1,
      };
    });

    await expect(cancelSentRequest('bia')).rejects.toThrow(NOT_PENDING_MESSAGE);
  });

  it('should rethrow other write errors', async () => {
    const error = new Error('network');
    databaseMock.update.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(cancelSentRequest('bia')).rejects.toBe(error);
  });
});

describe('removeContact', () => {
  beforeEach(signInAsAna);

  it('should delete both sides of the contact in one atomic update', async () => {
    await removeContact('bia');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'contacts/ana/bia': null,
      'contacts/bia/ana': null,
    });
    expect(databaseMock.remove).not.toHaveBeenCalled();
    expect(databaseMock.set).not.toHaveBeenCalled();
  });

  it('should give up with a timeout when the server does not answer', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
      const removal = removeContact('bia');
      jest.advanceTimersByTime(REMOVE_CONTACT_TIMEOUT_MS);
      await expect(removal).rejects.toThrow(
        'A operação passou do tempo limite.',
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('should require a signed-in user', async () => {
    mockAuth.currentUser = null;

    await expect(removeContact('bia')).rejects.toThrow(
      'Sua sessão expirou. Entre novamente.',
    );
    expect(databaseMock.update).not.toHaveBeenCalled();
  });
});

const NOW = Date.UTC(2026, 11, 14, 12, 0);
const DAY = 24 * 60 * 60 * 1000;

function sentRequest(id: string, createdAt: number): SentRequest {
  return { id, email: `${id}@example.com`, createdAt };
}

describe('sortNewestFirst', () => {
  it('should list the requests from newest to oldest', () => {
    const requests = [
      sentRequest('old', NOW - 3 * DAY),
      sentRequest('new', NOW - 1000),
      sentRequest('mid', NOW - DAY),
    ];

    expect(sortNewestFirst(requests).map(request => request.id)).toEqual([
      'new',
      'mid',
      'old',
    ]);
  });

  it('should count "Enviados (2)" for 3 sent, one 31 days old and one declined', () => {
    // BR-REQ-010: a recusa apagou o pedido do nó; o de 31 dias continua valendo.
    const sentBeforeDecline = [
      sentRequest('recent', NOW - DAY),
      sentRequest('old', NOW - 31 * DAY),
      sentRequest('declined', NOW - 2 * DAY),
    ];
    const afterDecline = sentBeforeDecline.filter(
      request => request.id !== 'declined',
    );

    expect(sortNewestFirst(afterDecline)).toHaveLength(2);
  });

  it('should keep a received request older than 30 days', () => {
    const requests = [sentRequest('old', NOW - 31 * DAY)];

    expect(sortNewestFirst(requests).map(request => request.id)).toEqual([
      'old',
    ]);
  });

  it('should order requests with the same date by id', () => {
    const requests = [sentRequest('b', NOW), sentRequest('a', NOW)];

    expect(sortNewestFirst(requests).map(request => request.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('should be empty when there are no requests', () => {
    expect(sortNewestFirst([])).toEqual([]);
  });

  it('should not change the original list', () => {
    const requests = [sentRequest('old', NOW - DAY), sentRequest('new', NOW)];

    sortNewestFirst(requests);

    expect(requests.map(request => request.id)).toEqual(['old', 'new']);
  });
});

describe('sentRequestDisplayName', () => {
  it('should show the profile name when there is one', () => {
    expect(
      sentRequestDisplayName({ name: 'Bia', email: 'bia@example.com' }),
    ).toBe('Bia');
  });

  it('should show the email when there is no name', () => {
    expect(sentRequestDisplayName({ email: 'bia@example.com' })).toBe(
      'bia@example.com',
    );
  });
});

describe('subscribeSentRequests', () => {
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

  it('should listen to the user sent requests, validated and newest first', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    let listenedPath: unknown;
    onValueMock.mockImplementation((path, onData) => {
      listenedPath = path;
      onData(
        listSnapshot([
          { key: 'bia', value: { email: 'bia@example.com', createdAt: 1 } },
          {
            key: 'caio',
            value: { name: 'Caio', email: 'caio@example.com', createdAt: 2 },
          },
          { key: 'forged', value: { email: 'x@example.com' } },
        ]),
      );
      return () => undefined;
    });
    const onData = jest.fn();

    subscribeSentRequests('ana', onData, jest.fn());

    expect(listenedPath).toBe('sentRequests/ana');
    expect(onData).toHaveBeenCalledWith([
      { id: 'caio', name: 'Caio', email: 'caio@example.com', createdAt: 2 },
      { id: 'bia', email: 'bia@example.com', createdAt: 1 },
    ]);
    warn.mockRestore();
  });
});

describe('stale cached name (write-sets W2)', () => {
  const RENAMED = { name: 'Ana Souza', email: 'ana@example.com', createdAt: 1 };

  beforeEach(async () => {
    await signInAsAna();
    mockData['userEmails/bia@example,com'] = 'bia';
  });

  it('should send the request again with my new name after a denial', async () => {
    await getMyProfileName(); // cache com "Ana"
    mockData['users/ana'] = RENAMED;
    databaseMock.update.mockRejectedValueOnce(permissionDenied());

    await sendContactRequest('bia@example.com');

    expect(databaseMock.update).toHaveBeenCalledTimes(2);
    expect(databaseMock.update).toHaveBeenLastCalledWith(
      '',
      expect.objectContaining({
        'contactRequests/bia/ana': expect.objectContaining({
          name: 'Ana Souza',
        }),
      }),
    );
  });

  it('should keep the neutral denial when my name did not change', async () => {
    databaseMock.update.mockRejectedValueOnce(permissionDenied());

    await expect(sendContactRequest('bia@example.com')).rejects.toMatchObject({
      code: 'request-not-allowed',
    });
    expect(databaseMock.update).toHaveBeenCalledTimes(1);
  });

  it('should accept again with my new name after a denial', async () => {
    await getMyProfileName();
    mockData['users/ana'] = RENAMED;
    mockData['contactRequests/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    };
    databaseMock.update.mockRejectedValueOnce(permissionDenied());

    await acceptContactRequest({
      id: 'bia',
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1,
    });

    expect(databaseMock.update).toHaveBeenCalledTimes(2);
    expect(databaseMock.update).toHaveBeenLastCalledWith(
      '',
      expect.objectContaining({
        'contacts/bia/ana': expect.objectContaining({ name: 'Ana Souza' }),
      }),
    );
  });
});
