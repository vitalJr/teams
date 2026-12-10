import {
  databaseMock,
  mockAuth,
  mockData,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { onValue } from 'firebase/database';
import { signOut } from '../src/modules/auth/auth.service';
import {
  MESSAGES_PAGE_SIZE,
  sendMessage,
  subscribeMessages,
} from '../src/modules/chat/chat.service';

jest.mock('firebase/database', () => {
  const base = require('../test-utils/firebaseMocks').databaseMock;
  return {
    ...base,
    push: jest.fn(() => ({ key: 'm1' })),
    // Cada parte da consulta vira um valor simples, para conferir a consulta montada.
    query: (path: string, ...constraints: unknown[]) => ({
      path,
      constraints,
    }),
    orderByChild: (field: string) => ({ orderByChild: field }),
    limitToLast: (limit: number) => ({ limitToLast: limit }),
    onValue: jest.fn(() => () => undefined),
  };
});
jest.mock('firebase/auth', () => ({ signOut: jest.fn(async () => undefined) }));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

describe('sendMessage', () => {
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

  it('should write a text message and both summaries in one atomic update', async () => {
    await sendMessage(
      { id: 'bia', name: 'Bia', email: 'bia@example.com' },
      '  oi  ',
    );

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'messages/ana_bia/m1': {
        type: 'text',
        senderUid: 'ana',
        text: 'oi',
        createdAt: 0,
      },
      'conversations/ana/bia': {
        name: 'Bia',
        email: 'bia@example.com',
        lastMessage: 'oi',
        updatedAt: 0,
      },
      'conversations/bia/ana': {
        name: 'Ana',
        email: 'ana@example.com',
        lastMessage: 'oi',
        updatedAt: 0,
      },
    });
  });

  it('should show a neutral message when the rules deny the send', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });
    });

    await expect(
      sendMessage({ id: 'bia', name: 'Bia', email: 'bia@example.com' }, 'oi'),
    ).rejects.toThrow('Não foi possível enviar a mensagem para este contato.');
  });

  it('should rethrow other send errors', async () => {
    const error = new Error('network');
    databaseMock.update.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(
      sendMessage({ id: 'bia', name: 'Bia', email: 'bia@example.com' }, 'oi'),
    ).rejects.toBe(error);
  });
});

describe('subscribeMessages', () => {
  beforeEach(() => resetMocks());

  it('should query the last page ordered by createdAt', () => {
    subscribeMessages('bia', 'ana', jest.fn(), jest.fn());

    expect(onValue).toHaveBeenCalledWith(
      {
        path: 'messages/ana_bia',
        constraints: [
          { orderByChild: 'createdAt' },
          { limitToLast: MESSAGES_PAGE_SIZE },
        ],
      },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should read at most 100 messages, the limit the rules allow', () => {
    expect(MESSAGES_PAGE_SIZE).toBe(100);
  });
});
