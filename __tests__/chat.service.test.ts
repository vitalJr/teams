import {
  databaseMock,
  fakeSnapshot,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { onValue, push } from 'firebase/database';
import { ACCOUNT_DELETED_SEND_REJECTED } from '../src/lib/deleted-users';
import { toUserMessage } from '../src/lib/errors';
import { DIRECT_SEND_REJECTED } from '../src/lib/message-edit';
import { TimeoutError } from '../src/lib/timeout';
import { signOut } from '../src/modules/auth/auth.service';
import type { Conversation } from '../src/modules/chat/chat.schema';
import {
  ATTACHMENT_TIMEOUT_MS,
  buildSendImageUpdate,
  buildSendTextUpdate,
  chatAccess,
  clearConversation,
  countUnreadConversations,
  createImageMessage,
  createTextMessage,
  downloadImage,
  forgetBrokenImage,
  getSessionImage,
  getLoadedMessagesSnapshot,
  getSendRejectionsSnapshot,
  discardSessionData,
  getOutboxState,
  isMessageBy,
  isMessageOnServer,
  isSendNotAllowed,
  loadOlderMessages,
  markChatAsRead,
  markConversationAsRead,
  MESSAGES_PAGE_SIZE,
  readAttachment,
  rememberShownMessages,
  sendGroupMessage,
  sendMessage,
  subscribeChatPartnerCopy,
  subscribeClearedAt,
  subscribeMessages,
  shouldResetUnread,
  subscribeUnreadConversationsCount,
  subscribeUnreadCount,
  takeReturnedChatMessage,
  takeReturnedText,
  toDirectConversations,
  toGroupConversations,
  writeMessage,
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
    startAt: (value: number) => ({ startAt: value }),
    endAt: (value: number, key: string) => ({ endAt: [value, key] }),
    increment: (delta: number) => ({ increment: delta }),
    onValue: require('../test-utils/firebaseMocks').onValueMock,
  };
});
// Guarda o listener da sessão para simular sair da conta.
let mockAuthListener: ((user: { uid: string } | null) => void) | null = null;
jest.mock('firebase/auth', () => ({
  signOut: jest.fn(async () => undefined),
  onAuthStateChanged: (
    _auth: unknown,
    listener: (user: { uid: string } | null) => void,
  ) => {
    mockAuthListener = listener;
    return () => undefined;
  },
}));
jest.mock('../src/config/firebase', () => ({
  auth: require('../test-utils/firebaseMocks').mockAuth,
  db: {},
}));

/** Mensagens da fila, como a tela as vê. */
const outboxMessages = () => getOutboxState().entries.map(entry => entry.item);

describe('sendMessage', () => {
  beforeAll(() => {
    // O app está conectado: a fila entrega as mensagens ao SDK na hora.
    onValueMock.mockImplementation((path, onData) => {
      if (path === '.info/connected') {
        onData(fakeSnapshot(true));
      }
      return () => undefined;
    });
  });

  afterAll(() => {
    onValueMock.mockReset();
    onValueMock.mockImplementation(() => () => undefined);
  });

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

  const flushPromises = () =>
    new Promise<void>(resolve => setImmediate(() => resolve()));

  it('should write a text message and both summaries in one atomic update', async () => {
    sendMessage('bia', '  oi  ');
    await flushPromises();

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'messages/ana_bia/m1': {
        type: 'text',
        senderUid: 'ana',
        text: 'oi',
        createdAt: 0,
      },
      'conversations/ana/ana_bia/lastMessageId': 'm1',
      'conversations/ana/ana_bia/lastMessage': 'oi',
      'conversations/ana/ana_bia/lastMessageType': 'text',
      'conversations/ana/ana_bia/lastSenderUid': 'ana',
      'conversations/ana/ana_bia/updatedAt': 0,
      'conversations/ana/ana_bia/unreadCount': 0,
      'conversations/bia/ana_bia/lastMessageId': 'm1',
      'conversations/bia/ana_bia/lastMessage': 'oi',
      'conversations/bia/ana_bia/lastMessageType': 'text',
      'conversations/bia/ana_bia/lastSenderUid': 'ana',
      'conversations/bia/ana_bia/updatedAt': 0,
      'conversations/bia/ana_bia/unreadCount': { increment: 1 },
      'conversations/bia/ana_bia/name': 'Ana',
      'conversations/bia/ana_bia/email': 'ana@example.com',
      'typing/ana_bia/ana': null,
    });
  });

  it('should show the message as pending right away and clear it once the server confirms', async () => {
    let confirm = () => {};
    databaseMock.update.mockImplementationOnce(
      () =>
        new Promise<undefined>(resolve => (confirm = () => resolve(undefined))),
    );

    sendMessage('bia', 'oi');

    expect(outboxMessages()).toEqual([
      expect.objectContaining({ id: 'm1', chatId: 'ana_bia', text: 'oi' }),
    ]);
    await flushPromises();
    confirm();
    await flushPromises();
    expect(outboxMessages()).toEqual([]);
  });

  it('should drop pending messages silently when the user signs out', async () => {
    let reject: (error: unknown) => void = () => {};
    databaseMock.update.mockImplementationOnce(
      () => new Promise<undefined>((_resolve, fail) => (reject = fail)),
    );
    sendMessage('bia', 'oi');
    await flushPromises();

    mockAuthListener?.(null);
    reject(new Error('PERMISSION_DENIED'));
    await flushPromises();

    expect(getOutboxState()).toEqual({ entries: [] });
  });

  describe('returned text after signing out (FR-DLV-005)', () => {
    const sendPending = async (partnerUid: string, texts: string[]) => {
      texts.forEach(text => {
        databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
        sendMessage(partnerUid, text);
      });
      await flushPromises();
    };
    const signOutAndBackIn = (uid: string) => {
      mockAuthListener?.(null);
      mockAuth.currentUser = { uid, email: `${uid}@example.com` };
      mockAuthListener?.({ uid });
    };

    it('should stop sending and return the last pending text to the same user', async () => {
      await sendPending('bia', ['primeira', 'segunda']);

      signOutAndBackIn('ana');

      expect(outboxMessages()).toEqual([]);
      await expect(takeReturnedText('bia', false)).resolves.toBe('segunda');
    });

    it('should return a group text with its mentions (STEP-MEN-01)', async () => {
      const members = { ana: { role: 'admin', joinedAt: 1 }, bia: { role: 'member', joinedAt: 1 } };
      databaseMock.get.mockImplementationOnce(async () => ({
        exists: () => true,
        val: () => members,
        forEach: (visit: (child: unknown) => boolean | void) => {
          Object.entries(members).forEach(([key, value]) =>
            visit({ key, val: () => value, ref: { toString: () => key } }),
          );
          return false;
        },
      }));
      databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
      sendGroupMessage('G0123456789abcdefghi', '@Bia oi', { bia: 'Bia' });
      await flushPromises();

      signOutAndBackIn('ana');

      await expect(
        takeReturnedChatMessage('G0123456789abcdefghi', false),
      ).resolves.toEqual({ text: '@Bia oi', mentions: { bia: 'Bia' } });
    });

    it('should never show the returned text to another account', async () => {
      await sendPending('bia', ['oi']);

      signOutAndBackIn('caio');
      await expect(takeReturnedText('bia', false)).resolves.toBeNull();

      signOutAndBackIn('ana');
      await expect(takeReturnedText('bia', false)).resolves.toBe('oi');
    });

    it('should discard the returned text of a read-only conversation for good', async () => {
      await sendPending('bia', ['oi']);
      signOutAndBackIn('ana');

      await expect(takeReturnedText('bia', true)).resolves.toBeNull();
      await expect(takeReturnedText('bia', false)).resolves.toBeNull();
    });

    it('should discard pending and returned texts for good when the account is deleted', async () => {
      await sendPending('bia', ['pendente']);
      signOutAndBackIn('ana');
      await sendPending('caio', ['outra']);

      discardSessionData();
      signOutAndBackIn('ana');

      expect(outboxMessages()).toEqual([]);
      await expect(takeReturnedText('bia', false)).resolves.toBeNull();
      await expect(takeReturnedText('caio', false)).resolves.toBeNull();
    });

    it('should not return a message that reached the server before signing out', async () => {
      await sendPending('bia', ['oi']);
      mockData['messages/ana_bia/m1'] = {
        type: 'text',
        senderUid: 'ana',
        text: 'oi',
        createdAt: 5,
      };

      signOutAndBackIn('ana');

      await expect(takeReturnedText('bia', false)).resolves.toBeNull();
    });
  });

  it('should keep pending messages while the same user stays signed in', async () => {
    databaseMock.update.mockImplementationOnce(() => new Promise(() => {}));
    sendMessage('bia', 'oi');
    await flushPromises();

    mockAuthListener?.({ uid: 'ana' });

    expect(outboxMessages()).toHaveLength(1);
    mockAuthListener?.(null); // não deixa a pendente para os próximos testes
  });

  it('should reject an empty message before queueing it', () => {
    expect(() => sendMessage('bia', '   ')).toThrow('Digite uma mensagem.');
    expect(outboxMessages()).toEqual([]);
  });

  it('should report a send denied by the rules with a neutral message', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });
    });

    sendMessage('bia', 'oi');
    await flushPromises();

    const [entry] = getOutboxState().entries;
    expect(entry?.item.id).toBe('m1');
    expect(entry?.status).toBe('failed');
    expect(entry?.canRetry).toBe(false);
    expect(entry?.rejection).toEqual(
      expect.objectContaining({
        message: 'Não foi possível enviar. Vocês não são mais contatos.',
      }),
    );
    mockAuthListener?.(null); // não deixa a falha para os próximos testes
  });

  it('should remember a rejected send with the contact createdAt I had at that moment', async () => {
    mockData['contacts/ana/bia'] = {
      name: 'Bia',
      email: 'bia@example.com',
      createdAt: 1000,
    };
    databaseMock.update.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });
    });

    sendMessage('bia', 'oi');
    await flushPromises();
    await flushPromises();

    expect(getSendRejectionsSnapshot().get('ana/ana_bia')).toBe(1000);
    mockAuthListener?.(null);
    expect(getSendRejectionsSnapshot().size).toBe(0);
  });

  it('should remember a rejected send with no contact as null', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });
    });

    sendMessage('bia', 'oi');
    await flushPromises();
    await flushPromises();

    expect(getSendRejectionsSnapshot().get('ana/ana_bia')).toBeNull();
    mockAuthListener?.(null);
  });

  it('should treat a send denied by the rules as sent when my message is already on the server', async () => {
    databaseMock.update.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED: Permission denied'), {
        code: 'PERMISSION_DENIED',
      });
    });
    mockData['messages/ana_bia/m1'] = {
      type: 'text',
      senderUid: 'ana',
      text: 'oi',
      createdAt: 5,
    };

    sendMessage('bia', 'oi');
    await flushPromises();
    await flushPromises();

    expect(outboxMessages()).toEqual([]);
  });
});

describe('messages kept for the Conversas search (FR-SRC-004)', () => {
  const shown = [
    { id: 'm1', type: 'text', text: 'Rua das Flores, 120', createdAt: 1 },
  ];
  const findsAna = (uid: string) =>
    getLoadedMessagesSnapshot().hasMatch(uid, 'ana_bia', 'flores');

  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockAuthListener?.({ uid: 'ana' });
  });

  it('should find the conversation by a message the chat showed', () => {
    rememberShownMessages('ana', 'bia', shown);

    expect(findsAna('ana')).toBe(true);
  });

  it('should forget the messages when signing out', () => {
    rememberShownMessages('ana', 'bia', shown);

    mockAuthListener?.(null);
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockAuthListener?.({ uid: 'ana' });

    expect(findsAna('ana')).toBe(false);
  });

  it('should not let another account find the conversation', () => {
    rememberShownMessages('ana', 'bia', shown);

    mockAuthListener?.(null);
    mockAuth.currentUser = { uid: 'bia', email: 'bia@example.com' };
    mockAuthListener?.({ uid: 'bia' });

    expect(findsAna('bia')).toBe(false);
    expect(findsAna('ana')).toBe(false);
  });

  it('should forget the messages when the conversation is cleared (BR-SRC-007)', async () => {
    rememberShownMessages('ana', 'bia', shown);

    await clearConversation('ana', 'bia');

    expect(findsAna('ana')).toBe(false);
  });

  it('should ignore messages shown after the session ended', () => {
    mockAuthListener?.(null);
    mockAuth.currentUser = null;

    rememberShownMessages('ana', 'bia', shown);

    expect(findsAna('ana')).toBe(false);
  });
});

describe('readAttachment (A19)', () => {
  const IMAGE = 'data:image/jpeg;base64,AAAA';

  beforeEach(() => resetMocks());

  it('should read the full image once, by id', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;

    await expect(readAttachment('ana_bia', 'm1')).resolves.toBe(IMAGE);
    expect(databaseMock.get).toHaveBeenCalledTimes(1);
    expect(databaseMock.get).toHaveBeenCalledWith('attachments/ana_bia/m1');
  });

  it('should fail when the attachment is missing', async () => {
    await expect(readAttachment('ana_bia', 'm1')).rejects.toMatchObject({
      code: 'image-unavailable',
    });
  });

  it('should fail when the attachment is out of format', async () => {
    mockData['attachments/ana_bia/m1'] = 'data:image/png;base64,AAAA';

    await expect(readAttachment('ana_bia', 'm1')).rejects.toMatchObject({
      code: 'image-unavailable',
    });
  });

  it('should give up after 15 s without an answer (question 28)', async () => {
    jest.useFakeTimers();
    try {
      databaseMock.get.mockReturnValueOnce(new Promise(() => undefined));
      const outcome = readAttachment('ana_bia', 'm1').catch(
        (error: unknown) => error,
      );

      jest.advanceTimersByTime(ATTACHMENT_TIMEOUT_MS);

      await expect(outcome).resolves.toBeInstanceOf(TimeoutError);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('downloadImage (FR-ATT-002, BR-ATT-010)', () => {
  const IMAGE = 'data:image/jpeg;base64,AAAA';

  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
    mockAuthListener?.({ uid: 'ana' });
    // Cada teste começa sem imagens da sessão.
    mockAuthListener?.(null);
    mockAuthListener?.({ uid: 'ana' });
  });

  it('should keep the downloaded image for the session', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;

    await expect(downloadImage('ana_bia', 'm1', true)).resolves.toBe(true);

    expect(getSessionImage('ana_bia', 'm1')).toEqual({
      status: 'loaded',
      uri: IMAGE,
    });
  });

  it('should open the same image three times with a single download', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;

    await downloadImage('ana_bia', 'm1', true);
    await downloadImage('ana_bia', 'm1', true);
    await downloadImage('ana_bia', 'm1', true);

    expect(databaseMock.get).toHaveBeenCalledTimes(1);
  });

  it('should fail at once without a connection, without reading', async () => {
    await expect(downloadImage('ana_bia', 'm1', false)).resolves.toBe(false);

    expect(databaseMock.get).not.toHaveBeenCalled();
    expect(getSessionImage('ana_bia', 'm1')).toEqual({ status: 'error' });
  });

  it('should still open a downloaded image without a connection', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;
    await downloadImage('ana_bia', 'm1', true);

    await expect(downloadImage('ana_bia', 'm1', false)).resolves.toBe(true);
  });

  it('should show the error state when the attachment is missing, and retry on the next tap', async () => {
    await expect(downloadImage('ana_bia', 'm1', true)).resolves.toBe(false);
    expect(getSessionImage('ana_bia', 'm1')).toEqual({ status: 'error' });

    mockData['attachments/ana_bia/m1'] = IMAGE;
    await expect(downloadImage('ana_bia', 'm1', true)).resolves.toBe(true);
  });

  it('should show the error state when the read is denied, without logging it', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    databaseMock.get.mockRejectedValueOnce(
      Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' }),
    );

    await expect(downloadImage('ana_bia', 'm1', true)).resolves.toBe(false);

    expect(getSessionImage('ana_bia', 'm1')).toEqual({ status: 'error' });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('should forget the downloaded images when signing out', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;
    await downloadImage('ana_bia', 'm1', true);

    mockAuthListener?.(null);

    expect(getSessionImage('ana_bia', 'm1')).toBeUndefined();
  });

  it('should forget an image that could not be shown', async () => {
    mockData['attachments/ana_bia/m1'] = IMAGE;
    await downloadImage('ana_bia', 'm1', true);

    forgetBrokenImage('ana_bia', 'm1');

    expect(getSessionImage('ana_bia', 'm1')).toEqual({ status: 'error' });
  });
});

describe('isMessageBy', () => {
  const stored = { type: 'text', senderUid: 'ana', text: 'oi', createdAt: 5 };

  it('should accept a stored message from the same author', () => {
    expect(isMessageBy(stored, 'ana')).toBe(true);
  });

  it('should reject a stored message from another author', () => {
    expect(isMessageBy(stored, 'bia')).toBe(false);
  });

  it('should reject a missing message', () => {
    expect(isMessageBy(null, 'ana')).toBe(false);
  });
});

describe('isMessageOnServer', () => {
  beforeEach(() => resetMocks());

  const message = {
    id: 'm1',
    chatId: 'ana_bia',
    partnerUid: 'bia',
    type: 'text',
    senderUid: 'ana',
    text: 'oi',
    createdAt: 1,
  };

  it('should read the message by id', async () => {
    mockData['messages/ana_bia/m1'] = {
      type: 'text',
      senderUid: 'ana',
      text: 'oi',
      createdAt: 9,
    };

    await expect(isMessageOnServer(message)).resolves.toBe(true);
    expect(databaseMock.get).toHaveBeenCalledWith('messages/ana_bia/m1');
  });

  it('should say no when the message is not there', async () => {
    await expect(isMessageOnServer(message)).resolves.toBe(false);
  });
});

describe('isSendNotAllowed', () => {
  beforeEach(async () => {
    await signOut();
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should be a final rejection only for the rules denial', async () => {
    const denied = Object.assign(new Error('PERMISSION_DENIED'), {
      code: 'PERMISSION_DENIED',
    });
    databaseMock.update.mockImplementationOnce(async () => {
      throw denied;
    });
    const error = await writeMessage(
      {
        id: 'm1',
        chatId: 'ana_bia',
        partnerUid: 'bia',
        type: 'text',
        senderUid: 'ana',
        text: 'oi',
        createdAt: 1,
      },
      { name: 'Ana', email: 'ana@example.com' },
    ).catch((writeError: unknown) => writeError);

    expect(isSendNotAllowed(error)).toBe(true);
    expect(isSendNotAllowed(new Error('network'))).toBe(false);
  });
});

describe('createTextMessage', () => {
  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should create the message on the device with the push id (BR-DLV-001)', () => {
    expect(createTextMessage('bia', ' oi ')).toEqual({
      id: 'm1',
      chatId: 'ana_bia',
      partnerUid: 'bia',
      type: 'text',
      senderUid: 'ana',
      text: 'oi',
      createdAt: expect.any(Number),
    });
  });

  it('should reject a message over the character limit', () => {
    expect(() => createTextMessage('bia', 'a'.repeat(1001))).toThrow(
      'A mensagem pode ter no máximo 1000 caracteres.',
    );
  });
});

describe('writeMessage', () => {
  const message = {
    id: 'm1',
    chatId: 'ana_bia',
    partnerUid: 'bia',
    type: 'text',
    senderUid: 'ana',
    text: 'oi',
    createdAt: 1,
  };
  const profile = { name: 'Ana', email: 'ana@example.com' };

  beforeEach(() => resetMocks());

  it('should start the write before awaiting anything, to keep the queue order', async () => {
    const write = writeMessage(message, profile);

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    await write;
  });

  describe('when my name changed on another device (write-sets W2)', () => {
    const denied = () =>
      Object.assign(new Error('PERMISSION_DENIED'), {
        code: 'PERMISSION_DENIED',
      });

    beforeEach(async () => {
      await signOut();
      resetMocks();
      mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => jest.restoreAllMocks());

    it('should re-read my profile and send once more with the new name', async () => {
      mockData['users/ana'] = {
        name: 'Ana Souza',
        email: 'ana@example.com',
        createdAt: 1,
      };
      databaseMock.update.mockRejectedValueOnce(denied());

      await writeMessage(message, profile);

      expect(databaseMock.update).toHaveBeenCalledTimes(2);
      expect(databaseMock.update).toHaveBeenLastCalledWith(
        '',
        expect.objectContaining({
          'conversations/bia/ana_bia/name': 'Ana Souza',
        }),
      );
    });

    it('should be a final rejection when the name did not change', async () => {
      mockData['users/ana'] = { ...profile, createdAt: 1 };
      databaseMock.update.mockRejectedValueOnce(denied());

      const error = await writeMessage(message, profile).catch(
        (writeError: unknown) => writeError,
      );
      expect(isSendNotAllowed(error)).toBe(true);
      expect(databaseMock.update).toHaveBeenCalledTimes(1);
    });

    it('should fail with "Esta conta foi excluída." when the partner has the deletion marker (FR-DEL-002)', async () => {
      mockData['users/ana'] = { ...profile, createdAt: 1 };
      mockData['deletedUsers/bia'] = { deletedAt: 1 };
      databaseMock.update.mockRejectedValueOnce(denied());

      const error = await writeMessage(message, profile).catch(
        (writeError: unknown) => writeError,
      );
      expect(isSendNotAllowed(error)).toBe(true);
      expect(toUserMessage(error)).toBe(ACCOUNT_DELETED_SEND_REJECTED);
    });

    it('should keep the neutral reason when the partner has no deletion marker', async () => {
      mockData['users/ana'] = { ...profile, createdAt: 1 };
      databaseMock.update.mockRejectedValueOnce(denied());

      // Outro contato: o positivo de "bia" vale para a sessão inteira (A27).
      const toCaio = { ...message, chatId: 'ana_caio', partnerUid: 'caio' };
      const error = await writeMessage(toCaio, profile).catch(
        (writeError: unknown) => writeError,
      );
      expect(toUserMessage(error)).toBe(DIRECT_SEND_REJECTED);
    });

    it('should not lock the chat when the re-read fails', async () => {
      databaseMock.update.mockRejectedValueOnce(denied());
      databaseMock.get.mockRejectedValueOnce(new Error('offline'));

      const error = await writeMessage(message, profile).catch(
        (writeError: unknown) => writeError,
      );
      expect(isSendNotAllowed(error)).toBe(false);
    });
  });

  it('should rethrow other send errors', async () => {
    const error = new Error('network');
    databaseMock.update.mockImplementationOnce(async () => {
      throw error;
    });

    await expect(writeMessage(message, profile)).rejects.toBe(error);
  });
});

describe('subscribeMessages', () => {
  beforeEach(() => resetMocks());

  it('should query the last page ordered by createdAt', () => {
    subscribeMessages('bia', 'ana', undefined, jest.fn(), jest.fn());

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

  it('should start right after clearedAt when the conversation was cleared (W19)', () => {
    subscribeMessages('bia', 'ana', 1000, jest.fn(), jest.fn());

    expect(onValue).toHaveBeenCalledWith(
      {
        path: 'messages/ana_bia',
        constraints: [
          { orderByChild: 'createdAt' },
          { startAt: 1001 },
          { limitToLast: MESSAGES_PAGE_SIZE },
        ],
      },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should open the chat with a page of 50 messages (BR-HIS-001)', () => {
    expect(MESSAGES_PAGE_SIZE).toBe(50);
  });
});

describe('loadOlderMessages', () => {
  type Row = { key: string; value: unknown };
  // O mínimo de um DataSnapshot de lista: `size` e `forEach` na ordem da consulta.
  const listSnapshot = (rows: Row[]) => ({
    size: rows.length,
    forEach: (visit: (child: unknown) => boolean) => {
      rows.forEach(row =>
        visit({ key: row.key, val: () => row.value, ref: row.key }),
      );
    },
  });
  const messageRow = (key: string, createdAt: number): Row => ({
    key,
    value: { type: 'text', senderUid: 'ana', text: key, createdAt },
  });
  const rows = (count: number, lastKey: string) => [
    ...Array.from({ length: count - 1 }, (_, i) => messageRow(`m${i}`, i)),
    messageRow(lastKey, count),
  ];
  const cursor = { id: 'cursor', createdAt: 51 };

  beforeEach(() => resetMocks());

  it('should query the page before the cursor by createdAt and key (A13)', async () => {
    databaseMock.get.mockResolvedValueOnce(listSnapshot([]) as never);

    await loadOlderMessages('bia', 'ana', cursor);

    expect(databaseMock.get).toHaveBeenCalledWith({
      path: 'messages/ana_bia',
      constraints: [
        { orderByChild: 'createdAt' },
        { endAt: [51, 'cursor'] },
        { limitToLast: MESSAGES_PAGE_SIZE + 1 },
      ],
    });
  });

  it('should start the older page right after clearedAt (W19)', async () => {
    databaseMock.get.mockResolvedValueOnce(listSnapshot([]) as never);

    await loadOlderMessages('bia', 'ana', cursor, 10);

    expect(databaseMock.get).toHaveBeenCalledWith({
      path: 'messages/ana_bia',
      constraints: [
        { orderByChild: 'createdAt' },
        { startAt: 11 },
        { endAt: [51, 'cursor'] },
        { limitToLast: MESSAGES_PAGE_SIZE + 1 },
      ],
    });
  });

  it('should report the start of the chat when the page after clearedAt is short', async () => {
    databaseMock.get.mockResolvedValueOnce(
      listSnapshot(rows(5, 'cursor')) as never,
    );

    const page = await loadOlderMessages('bia', 'ana', cursor, 10);

    expect(page.hasMore).toBe(false);
  });

  it('should drop the cursor and report more when a full page came back', async () => {
    databaseMock.get.mockResolvedValueOnce(
      listSnapshot(rows(MESSAGES_PAGE_SIZE + 1, 'cursor')) as never,
    );

    const page = await loadOlderMessages('bia', 'ana', cursor);

    expect(page.messages).toHaveLength(MESSAGES_PAGE_SIZE);
    expect(page.messages.map(m => m.id)).not.toContain('cursor');
    expect(page.hasMore).toBe(true);
  });

  it('should report the start of the chat when less than a page came back', async () => {
    databaseMock.get.mockResolvedValueOnce(
      listSnapshot(rows(10, 'cursor')) as never,
    );

    const page = await loadOlderMessages('bia', 'ana', cursor);

    expect(page.messages).toHaveLength(9);
    expect(page.hasMore).toBe(false);
  });

  it('should keep paging when an invalid record was dropped from a full page', async () => {
    const page = rows(MESSAGES_PAGE_SIZE + 1, 'cursor');
    page[0] = { key: 'broken', value: { text: 'sem autor' } };
    databaseMock.get.mockResolvedValueOnce(listSnapshot(page) as never);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const result = await loadOlderMessages('bia', 'ana', cursor);
    warn.mockRestore();

    expect(result.messages).toHaveLength(MESSAGES_PAGE_SIZE - 1);
    expect(result.hasMore).toBe(true);
  });
});

describe('buildSendTextUpdate', () => {
  const update = buildSendTextUpdate({
    chatId: 'ana_bia',
    messageId: 'm1',
    myUid: 'bia',
    myProfile: { name: 'Bia', email: 'bia@example.com' },
    partnerUid: 'ana',
    text: 'olá',
  });

  it('should key both summaries by the chatId', () => {
    const summaryPaths = Object.keys(update).filter(path =>
      path.startsWith('conversations/'),
    );

    expect(summaryPaths.length).toBe(14);
    expect(
      summaryPaths.every(
        path =>
          path.startsWith('conversations/bia/ana_bia/') ||
          path.startsWith('conversations/ana/ana_bia/'),
      ),
    ).toBe(true);
  });

  it('should add one unread message only to the other participant', () => {
    expect(update['conversations/ana/ana_bia/unreadCount']).toEqual({
      increment: 1,
    });
    expect(update['conversations/bia/ana_bia/unreadCount']).toBe(0);
  });

  it('should write my name and email only in the other person summary', () => {
    expect(update['conversations/ana/ana_bia/name']).toBe('Bia');
    expect(update['conversations/ana/ana_bia/email']).toBe('bia@example.com');
    // As regras comparam com users/{outro}, que eu não posso ler.
    expect(update['conversations/bia/ana_bia/name']).toBeUndefined();
    expect(update['conversations/bia/ana_bia/email']).toBeUndefined();
  });

  it('should point both previews at the new message', () => {
    expect(update['conversations/ana/ana_bia/lastMessageId']).toBe('m1');
    expect(update['conversations/bia/ana_bia/lastMessageId']).toBe('m1');
    expect(update['messages/ana_bia/m1']).toEqual({
      type: 'text',
      senderUid: 'bia',
      text: 'olá',
      createdAt: 0,
    });
  });
});

describe('buildSendImageUpdate (W13)', () => {
  const IMAGE = {
    fullImage: 'data:image/jpeg;base64,FULL',
    thumbnail: 'data:image/jpeg;base64,THUMB',
    width: 1024,
    height: 768,
  };
  const build = (caption: string) =>
    buildSendImageUpdate({
      chatId: 'ana_bia',
      messageId: 'm1',
      myUid: 'ana',
      myProfile: { name: 'Ana', email: 'ana@example.com' },
      partnerUid: 'bia',
      caption,
      image: IMAGE,
    });

  it('should write exactly the W13 map in one update, with the caption', () => {
    expect(build('praia')).toEqual({
      'messages/ana_bia/m1': {
        type: 'image',
        senderUid: 'ana',
        text: 'praia',
        image: { thumbnail: IMAGE.thumbnail, width: 1024, height: 768 },
        createdAt: 0,
      },
      'attachments/ana_bia/m1': IMAGE.fullImage,
      'conversations/ana/ana_bia/lastMessageId': 'm1',
      'conversations/ana/ana_bia/lastMessage': 'praia',
      'conversations/ana/ana_bia/lastMessageType': 'image',
      'conversations/ana/ana_bia/lastSenderUid': 'ana',
      'conversations/ana/ana_bia/updatedAt': 0,
      'conversations/ana/ana_bia/unreadCount': 0,
      'conversations/bia/ana_bia/lastMessageId': 'm1',
      'conversations/bia/ana_bia/lastMessage': 'praia',
      'conversations/bia/ana_bia/lastMessageType': 'image',
      'conversations/bia/ana_bia/lastSenderUid': 'ana',
      'conversations/bia/ana_bia/updatedAt': 0,
      'conversations/bia/ana_bia/unreadCount': { increment: 1 },
      'conversations/bia/ana_bia/name': 'Ana',
      'conversations/bia/ana_bia/email': 'ana@example.com',
      'typing/ana_bia/ana': null,
    });
  });

  it('should leave text out of the message and write an empty preview without caption', () => {
    const update = build('');

    expect(update['messages/ana_bia/m1']).not.toHaveProperty('text');
    expect(update['conversations/ana/ana_bia/lastMessage']).toBe('');
    expect(update['conversations/bia/ana_bia/lastMessage']).toBe('');
  });
});

describe('createImageMessage', () => {
  const IMAGE = {
    fullImage: 'data:image/jpeg;base64,FULL',
    thumbnail: 'data:image/jpeg;base64,THUMB',
    width: 1024,
    height: 768,
  };

  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should create the image message on the device with the push id', () => {
    expect(createImageMessage('bia', IMAGE, ' praia ')).toEqual({
      id: 'm1',
      chatId: 'ana_bia',
      partnerUid: 'bia',
      type: 'image',
      senderUid: 'ana',
      text: 'praia',
      image: { thumbnail: IMAGE.thumbnail, width: 1024, height: 768 },
      attachment: IMAGE.fullImage,
      createdAt: expect.any(Number),
    });
  });

  it('should send a caption with only spaces as no caption (BR-ATT-005)', () => {
    expect(createImageMessage('bia', IMAGE, '   ').text).toBe('');
  });

  it('should accept a caption of exactly 1000 characters', () => {
    expect(
      createImageMessage('bia', IMAGE, 'a'.repeat(1000)).text,
    ).toHaveLength(1000);
  });

  it('should reject an image outside the rules limits', () => {
    expect(() =>
      createImageMessage('bia', { ...IMAGE, width: 1025 }, ''),
    ).toThrow();
    expect(() =>
      createImageMessage('bia', { ...IMAGE, fullImage: 'not-an-image' }, ''),
    ).toThrow();
  });
});

describe('markChatAsRead', () => {
  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should reset my unread count without reading it first', async () => {
    await markChatAsRead('bia');

    expect(databaseMock.get).not.toHaveBeenCalled();
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'conversations/ana/ana_bia/unreadCount': 0,
    });
  });
});

describe('markConversationAsRead with the read receipt (W17, STEP-PRS-03)', () => {
  beforeEach(() => {
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should reset the counter and write my lastReadAt in the same update', async () => {
    await markConversationAsRead('ana_bia', true);

    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'conversations/ana/ana_bia/unreadCount': 0,
      'chatReads/ana_bia/ana': { lastReadAt: 0 },
    });
  });

  it('should retry once with only the counter when the rules deny the read receipt (read-only chat)', async () => {
    databaseMock.update.mockRejectedValueOnce(
      Object.assign(new Error('PERMISSION_DENIED'), {
        code: 'PERMISSION_DENIED',
      }),
    );

    await markConversationAsRead('ana_bia', true);

    expect(databaseMock.update).toHaveBeenCalledTimes(2);
    expect(databaseMock.update).toHaveBeenLastCalledWith('', {
      'conversations/ana/ana_bia/unreadCount': 0,
    });
  });
});

describe('shouldResetUnread', () => {
  it('should reset when there are unread messages', () => {
    expect(shouldResetUnread(3, undefined)).toBe(true);
  });

  it('should not reset when nothing is unread', () => {
    expect(shouldResetUnread(0, undefined)).toBe(false);
  });

  it('should not retry when the count is back to the value of a failed reset', () => {
    expect(shouldResetUnread(3, 3)).toBe(false);
  });

  it('should retry once a new message arrives after a failed reset', () => {
    expect(shouldResetUnread(4, 3)).toBe(true);
  });
});

describe('toDirectConversations', () => {
  const summary = (
    id: string,
    updatedAt: number,
    extra: Partial<Conversation> = {},
  ): Conversation => ({
    id,
    lastMessageId: 'm1',
    lastMessage: 'oi',
    lastMessageType: 'text',
    lastSenderUid: 'bia',
    updatedAt,
    unreadCount: 0,
    name: 'Bia',
    email: 'bia@example.com',
    ...extra,
  });
  const bia = {
    id: 'bia',
    name: 'Bia (contato)',
    email: 'bia@example.com',
    createdAt: 1,
  };

  it('should add the peer uid taken from the chatId', () => {
    const [conversation] = toDirectConversations(
      'ana',
      [summary('ana_bia', 1)],
      [],
    );

    expect(conversation?.peerUid).toBe('bia');
  });

  it('should order conversations from the most recent', () => {
    const list = toDirectConversations(
      'ana',
      [summary('ana_bia', 1), summary('ana_caio', 3), summary('ana_duda', 2)],
      [],
    );

    expect(list.map(c => c.id)).toEqual(['ana_caio', 'ana_duda', 'ana_bia']);
  });

  it('should break a tie in updatedAt by name', () => {
    const list = toDirectConversations(
      'ana',
      [
        summary('ana_caio', 5, { name: 'Caio' }),
        summary('ana_bia', 5, { name: 'Bia' }),
        summary('ana_duda', 9, { name: 'Duda' }),
      ],
      [],
    );

    expect(list.map(c => c.name)).toEqual(['Duda', 'Bia', 'Caio']);
  });

  it('should leave out groups and ids that are not 1:1 with me', () => {
    const list = toDirectConversations(
      'ana',
      [
        summary('-OH3kGroup', 1),
        summary('bia_caio', 2),
        summary('bia_ana', 3), // fora da ordem canônica
      ],
      [],
    );

    expect(list).toEqual([]);
  });

  it('should prefer the name written in the summary over the contact copy', () => {
    const [conversation] = toDirectConversations(
      'ana',
      [summary('ana_bia', 1, { name: 'Bia Nova' })],
      [bia],
    );

    expect(conversation?.name).toBe('Bia Nova');
  });

  it('should use the contact copy when the summary has no name', () => {
    const [conversation] = toDirectConversations(
      'ana',
      [summary('ana_bia', 1, { name: undefined })],
      [bia],
    );

    expect(conversation?.name).toBe('Bia (contato)');
  });

  it('should keep the conversation with a neutral name when no name is known', () => {
    const list = toDirectConversations(
      'ana',
      [summary('ana_bia', 1, { name: undefined, email: undefined })],
      [],
    );

    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe('Contato');
    expect(list[0]?.peerUid).toBe('bia');
  });
});

describe('countUnreadConversations (tab badge)', () => {
  it('should not count archived conversations (BR-MSG-008, D-MSG-1)', () => {
    expect(
      countUnreadConversations([
        { unreadCount: 2 },
        { unreadCount: 3, archivedAt: 10 },
        { unreadCount: 0 },
      ]),
    ).toBe(1);
  });

  it('should count a conversation again after it is unarchived', () => {
    expect(countUnreadConversations([{ unreadCount: 3 }])).toBe(1);
  });

  it('should not count muted conversations (BR-MUT-004)', () => {
    expect(
      countUnreadConversations([
        { unreadCount: 2 },
        { unreadCount: 4, mutedAt: 10 },
      ]),
    ).toBe(1);
  });

  it('should be zero when only muted conversations have unread messages', () => {
    expect(countUnreadConversations([{ unreadCount: 4, mutedAt: 10 }])).toBe(0);
  });

  it('should leave out the muted and the archived ones (BR-MUT-004 example)', () => {
    expect(
      countUnreadConversations([
        { unreadCount: 1 },
        { unreadCount: 2, mutedAt: 10 },
        { unreadCount: 3, archivedAt: 10, mutedAt: 10 },
      ]),
    ).toBe(1);
  });
});

describe('countUnreadConversations', () => {
  it('should count conversations with unread messages, not messages', () => {
    const list = [{ unreadCount: 3 }, { unreadCount: 0 }, { unreadCount: 1 }];

    expect(countUnreadConversations(list)).toBe(2);
  });

  it('should be zero when nothing is unread', () => {
    expect(countUnreadConversations([{ unreadCount: 0 }])).toBe(0);
    expect(countUnreadConversations([])).toBe(0);
  });
});

describe('subscribeUnreadCount', () => {
  const emit = (value: unknown) => {
    const onData = jest.fn();
    onValueMock.mockImplementationOnce((_query, onSnapshot) => {
      onSnapshot(fakeSnapshot(value));
      return () => undefined;
    });
    subscribeUnreadCount('ana', 'bia', onData, jest.fn());
    return onData;
  };

  it('should listen to my counter for the conversation', () => {
    emit(2);

    expect(onValue).toHaveBeenCalledWith(
      'conversations/ana/ana_bia/unreadCount',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should deliver the stored count', () => {
    expect(emit(4)).toHaveBeenCalledWith(4);
  });

  it('should deliver zero when the summary does not exist or is invalid', () => {
    expect(emit(null)).toHaveBeenCalledWith(0);
    expect(emit('3')).toHaveBeenCalledWith(0);
  });
});

describe('subscribeChatPartnerCopy', () => {
  const emit = (value: unknown) => {
    const onData = jest.fn();
    onValueMock.mockImplementationOnce((_query, onSnapshot) => {
      onSnapshot(fakeSnapshot(value));
      return () => undefined;
    });
    subscribeChatPartnerCopy('ana', 'bia', onData, jest.fn());
    return onData;
  };

  it('should listen to my summary of the conversation', () => {
    emit(null);

    expect(onValue).toHaveBeenCalledWith(
      'conversations/ana/ana_bia',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should deliver the name and email stored in the summary', () => {
    expect(
      emit({ name: 'Bia', email: 'bia@example.com', unreadCount: 0 }),
    ).toHaveBeenCalledWith({ name: 'Bia', email: 'bia@example.com' });
  });

  it('should deliver mutedAt when the conversation is muted (FR-MUT-001)', () => {
    expect(emit({ name: 'Bia', mutedAt: 50, unreadCount: 0 })).toHaveBeenCalledWith(
      { name: 'Bia', mutedAt: 50 },
    );
  });

  it('should deliver an empty copy when the summary has no name or email', () => {
    expect(emit({ unreadCount: 0 })).toHaveBeenCalledWith({});
  });

  it('should deliver null when there is no summary', () => {
    expect(emit(null)).toHaveBeenCalledWith(null);
  });

  it('should deliver the last message id for the W16 mark', () => {
    expect(
      emit({ name: 'Bia', lastMessageId: 'm9', unreadCount: 0 }),
    ).toHaveBeenCalledWith({ name: 'Bia', lastMessageId: 'm9' });
  });
});

describe('subscribeClearedAt', () => {
  const emit = (value: unknown) => {
    const onData = jest.fn();
    onValueMock.mockImplementationOnce((_query, onSnapshot) => {
      onSnapshot(fakeSnapshot(value));
      return () => undefined;
    });
    subscribeClearedAt('ana', 'bia', onData, jest.fn());
    return onData;
  };

  it('should listen to clearedAt in my summary of the conversation', () => {
    emit(null);

    expect(onValue).toHaveBeenCalledWith(
      'conversations/ana/ana_bia/clearedAt',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should deliver the time I cleared the conversation', () => {
    expect(emit(1234)).toHaveBeenCalledWith(1234);
  });

  it('should deliver undefined when the conversation was never cleared', () => {
    expect(emit(null)).toHaveBeenCalledWith(undefined);
  });

  it('should deliver undefined for an invalid value', () => {
    expect(emit('ontem')).toHaveBeenCalledWith(undefined);
  });
});

describe('clearConversation (W19)', () => {
  beforeEach(() => resetMocks());

  it('should write clearedAt, unreadCount and archivedAt in one root update', async () => {
    await clearConversation('bia', 'ana');

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    expect(databaseMock.update).toHaveBeenCalledWith('', {
      'conversations/bia/ana_bia/clearedAt': 0,
      'conversations/bia/ana_bia/unreadCount': 0,
      'conversations/bia/ana_bia/archivedAt': null,
    });
  });

  it('should reject when the server denies the write', async () => {
    const error = new Error('PERMISSION_DENIED');
    databaseMock.update.mockRejectedValueOnce(error as never);

    await expect(clearConversation('bia', 'ana')).rejects.toBe(error);
  });
});

describe('subscribeUnreadConversationsCount', () => {
  const summary = (unreadCount: number) => ({
    lastMessageId: 'm1',
    lastMessage: 'oi',
    lastMessageType: 'text',
    lastSenderUid: 'bia',
    updatedAt: 1,
    unreadCount,
  });
  const listSnapshot = (items: Record<string, unknown>) => ({
    val: () => items,
    forEach: (
      visit: (child: {
        key: string;
        val: () => unknown;
        ref: string;
      }) => boolean,
    ) => {
      Object.entries(items).forEach(([key, value]) =>
        visit({ key, val: () => value, ref: key }),
      );
    },
  });

  it('should count 1:1 conversations and groups with unread messages, each group as 1 (§25.6)', () => {
    const onData = jest.fn();
    onValueMock.mockImplementationOnce((_query, onList) => {
      onList(
        listSnapshot({
          ana_bia: summary(2),
          ana_caio: summary(0),
          ana_duda: summary(5),
          '-OH3kGroup': summary(7),
          bia_caio: summary(4),
        }),
      );
      return () => undefined;
    });

    subscribeUnreadConversationsCount('ana', onData, jest.fn());

    expect(onData).toHaveBeenCalledWith(3);
  });
});

describe('chatAccess', () => {
  const contact = { createdAt: 1000 };

  it('should wait while the contacts are loading', () => {
    expect(chatAccess(undefined, undefined)).toBe('unknown');
  });

  it('should be read-only when the other person is not my contact', () => {
    expect(chatAccess(null, undefined)).toBe('readOnly');
  });

  it('should accept messages when the other person is my contact and nothing was rejected', () => {
    expect(chatAccess(contact, undefined)).toBe('open');
  });

  it('should become read-only when a send was rejected while I had this same contact', () => {
    expect(chatAccess(contact, 1000)).toBe('readOnly');
  });

  it('should reopen when the contact was created again after the rejection', () => {
    expect(chatAccess({ createdAt: 2000 }, 1000)).toBe('open');
  });

  it('should reopen when the rejection happened with no contact and a contact exists now', () => {
    expect(chatAccess(contact, null)).toBe('open');
  });

  it('should not depend on the device clock, even when it is far ahead or behind the server', () => {
    // O contato tem horário do servidor; a recusa guarda esse mesmo valor.
    const serverCreatedAt = Date.UTC(2026, 11, 14);
    jest.useFakeTimers({ now: serverCreatedAt + 365 * 86_400_000 });
    try {
      expect(chatAccess({ createdAt: serverCreatedAt }, serverCreatedAt)).toBe(
        'readOnly',
      );
      jest.setSystemTime(serverCreatedAt - 365 * 86_400_000);
      expect(chatAccess({ createdAt: serverCreatedAt }, serverCreatedAt)).toBe(
        'readOnly',
      );
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('sendGroupMessage (W12, STEP-GRP-03)', () => {
  /** Lista de membros como o SDK a entrega (`forEach` nos filhos). */
  const membersSnapshot = (members: Record<string, unknown>) => ({
    val: () => members,
    forEach: (visit: (child: unknown) => boolean | void) => {
      Object.entries(members).forEach(([key, value]) =>
        visit({ key, val: () => value, ref: { toString: () => key } }),
      );
      return false;
    },
  });
  const flushPromises = () =>
    new Promise<void>(resolve => setImmediate(() => resolve()));
  const groupEntry = (messageId: string) =>
    getOutboxState().entries.find(entry => entry.item.id === messageId);

  beforeAll(() => {
    onValueMock.mockImplementation((path, onData) => {
      if (path === '.info/connected') {
        onData(fakeSnapshot(true));
      }
      return () => undefined;
    });
  });

  afterAll(() => {
    onValueMock.mockReset();
    onValueMock.mockImplementation(() => () => undefined);
  });

  beforeEach(async () => {
    await signOut();
    resetMocks();
    mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  });

  it('should write the group message with +1 unread for the other active members', async () => {
    (push as jest.Mock).mockReturnValueOnce({ key: 'g1' });
    databaseMock.get.mockImplementationOnce(async () => ({
      exists: () => true,
      ...membersSnapshot({
        ana: { role: 'admin', joinedAt: 1 },
        bia: { role: 'member', joinedAt: 1 },
        caio: { role: 'member', joinedAt: 1, leftAt: 2 },
      }),
    }));

    sendGroupMessage('G0123456789abcdefghi', ' oi ');
    await flushPromises();

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    const changes = (databaseMock.update.mock.calls[0] as unknown[])[1];
    expect(changes).toMatchObject({
      'messages/G0123456789abcdefghi/g1': {
        type: 'text',
        senderUid: 'ana',
        text: 'oi',
      },
      'conversations/ana/G0123456789abcdefghi/unreadCount': 0,
      'conversations/bia/G0123456789abcdefghi/unreadCount': { increment: 1 },
    });
    expect(changes).not.toHaveProperty(
      'conversations/caio/G0123456789abcdefghi/unreadCount',
    );
  });

  it('should write the chosen mentions that are still in the trimmed text (STEP-MEN-01)', async () => {
    (push as jest.Mock).mockReturnValueOnce({ key: 'g3' });
    databaseMock.get.mockImplementationOnce(async () => ({
      exists: () => true,
      ...membersSnapshot({
        ana: { role: 'admin', joinedAt: 1 },
        bia: { role: 'member', joinedAt: 1 },
      }),
    }));

    sendGroupMessage('G0123456789abcdefghi', ' @Bia oi ', { bia: 'Bia', caio: 'Caio' });
    await flushPromises();

    const changes = (databaseMock.update.mock.calls[0] as unknown[])[1] as Record<string, any>;
    expect(changes['messages/G0123456789abcdefghi/g3']).toMatchObject({
      text: '@Bia oi',
      mentions: { bia: 'Bia' },
    });
    expect(changes['conversations/bia/G0123456789abcdefghi/lastMessage']).toBe('@Bia oi');
  });

  it('should fail without "Tentar de novo" when I am no longer a member (§25.4)', async () => {
    (push as jest.Mock).mockReturnValueOnce({ key: 'g2' });
    databaseMock.get.mockImplementationOnce(async () => {
      throw Object.assign(new Error('PERMISSION_DENIED'), {
        code: 'PERMISSION_DENIED',
      });
    });

    sendGroupMessage('G0123456789abcdefghi', 'oi');
    await flushPromises();
    await flushPromises();

    expect(databaseMock.update).not.toHaveBeenCalled();
    expect(groupEntry('g2')).toMatchObject({
      status: 'failed',
      canRetry: false,
    });
    expect((groupEntry('g2')?.rejection as Error).message).toBe(
      'Não foi possível enviar. Você não faz mais parte deste grupo.',
    );
  });
});

describe('toGroupConversations', () => {
  const summary = (id: string, name?: string): Conversation => ({
    id,
    lastMessageId: 'm1',
    lastMessage: '',
    lastMessageType: 'system',
    lastSenderUid: 'bia',
    updatedAt: 1,
    unreadCount: 1,
    name,
  });

  it('should keep only the group summaries', () => {
    expect(
      toGroupConversations([
        summary('ana_bia', 'Bia'),
        summary('G0123456789abcdefghi', 'Equipe'),
      ]).map(group => group.id),
    ).toEqual(['G0123456789abcdefghi']);
  });

  it('should fall back to "Grupo" when the summary has no name', () => {
    expect(
      toGroupConversations([summary('G0123456789abcdefghi')])[0]?.name,
    ).toBe('Grupo');
  });
});

describe('countUnreadConversations with a mention mark (STEP-MEN-02)', () => {
  const mark = { lastMentionAt: 5, lastMentionBy: 'bia' };

  it('should not count a read group only because it has a mention mark', () => {
    const readWithMark = { unreadCount: 0, ...mark };

    expect(countUnreadConversations([readWithMark])).toBe(0);
  });

  it('should not count a muted group with a mention (BR-MUT-004)', () => {
    const mutedWithMark = { unreadCount: 3, mutedAt: 10, ...mark };

    expect(countUnreadConversations([mutedWithMark])).toBe(0);
  });

  it('should count an unread group with a mark as one conversation', () => {
    const unreadWithMark = { unreadCount: 3, ...mark };

    expect(countUnreadConversations([unreadWithMark, { unreadCount: 1 }])).toBe(2);
  });
});
