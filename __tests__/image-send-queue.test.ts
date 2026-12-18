import {
  databaseMock,
  fakeSnapshot,
  mockAuth,
  mockData,
  onValueMock,
  resetMocks,
} from '../test-utils/firebaseMocks';
import { signOut } from '../src/modules/auth/auth.service';
import type { PreparedImage } from '../src/modules/chat/chat.schema';
import {
  discardMessage,
  getOutboxState,
  getSessionImage,
  sendImage,
  sendMessage,
  takeReturnedText,
} from '../src/modules/chat/chat.service';

let mockNextId = 0;
jest.mock('firebase/database', () => {
  const base = require('../test-utils/firebaseMocks').databaseMock;
  return {
    ...base,
    push: jest.fn(() => {
      mockNextId += 1;
      return { key: `m${mockNextId}` };
    }),
    increment: (delta: number) => ({ increment: delta }),
    onValue: require('../test-utils/firebaseMocks').onValueMock,
  };
});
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

const IMAGE: PreparedImage = {
  fullImage: 'data:image/jpeg;base64,FULL',
  thumbnail: 'data:image/jpeg;base64,THUMB',
  width: 1024,
  height: 768,
};

/** Liga e desliga a conexão vista pela fila (`.info/connected`). */
let setConnected: (isConnected: boolean) => void = () => {};

const flushPromises = () =>
  new Promise<void>(resolve => setImmediate(() => resolve()));

/** Qual mensagem cada `update` gravou, na ordem em que foram entregues ao SDK. */
const writtenMessages = () =>
  databaseMock.update.mock.calls.map(call => {
    const updates = (call as unknown[])[1] as Record<string, unknown>;
    const messagePath = Object.keys(updates).find(path =>
      path.startsWith('messages/'),
    );
    return messagePath === undefined ? undefined : updates[messagePath];
  });

const signOutAndBackIn = (uid: string) => {
  mockAuthListener?.(null);
  mockAuth.currentUser = { uid, email: `${uid}@example.com` };
  mockAuthListener?.({ uid });
};

beforeAll(() => {
  onValueMock.mockImplementation((path, onData) => {
    if (path === '.info/connected') {
      setConnected = isConnected => onData(fakeSnapshot(isConnected));
    }
    return () => undefined;
  });
});

beforeEach(async () => {
  await signOut();
  resetMocks();
  mockAuth.currentUser = { uid: 'ana', email: 'ana@example.com' };
  mockData['users/ana'] = {
    name: 'Ana',
    email: 'ana@example.com',
    createdAt: 1,
  };
});

afterEach(() => {
  setConnected(false);
  mockAuthListener?.(null); // não deixa pendentes para o próximo teste
});

describe('sendImage (FR-ATT-001, FR-ATT-004)', () => {
  it('should show the image right away as sending, with the local full image', async () => {
    setConnected(false);
    sendImage('bia', IMAGE, ' praia ');
    await flushPromises();

    const [entry] = getOutboxState().entries;
    expect(entry?.status).toBe('sending');
    expect(entry?.item).toMatchObject({
      type: 'image',
      text: 'praia',
      image: { thumbnail: IMAGE.thumbnail, width: 1024, height: 768 },
    });
    expect(
      getSessionImage(entry?.item.chatId ?? '', entry?.item.id ?? ''),
    ).toEqual({
      status: 'loaded',
      uri: IMAGE.fullImage,
    });
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should write the message and the full image in a single update (BR-ATT-003)', async () => {
    setConnected(true);
    sendImage('bia', IMAGE, '');
    await flushPromises();

    expect(databaseMock.update).toHaveBeenCalledTimes(1);
    const updates = (
      databaseMock.update.mock.calls[0] as unknown[]
    )[1] as Record<string, unknown>;
    const [messagePath] = Object.keys(updates).filter(path =>
      path.startsWith('messages/'),
    );
    const messageId = messagePath?.split('/')[2];
    expect(updates[`attachments/ana_bia/${messageId}`]).toBe(IMAGE.fullImage);
    expect(getOutboxState().entries).toEqual([]);
  });

  it('should send text, image and text queued offline in that order when the connection returns (BR-ATT-007)', async () => {
    setConnected(false);
    sendMessage('bia', 'a');
    sendImage('bia', IMAGE, '');
    sendMessage('bia', 'b');
    await flushPromises();
    expect(databaseMock.update).not.toHaveBeenCalled();

    setConnected(true);
    await flushPromises();

    expect(writtenMessages()).toEqual([
      expect.objectContaining({ type: 'text', text: 'a' }),
      expect.objectContaining({ type: 'image' }),
      expect.objectContaining({ type: 'text', text: 'b' }),
    ]);
  });

  it('should never send a pending image deleted before it left the device', async () => {
    setConnected(false);
    // Sem confirmação em 15 s, ela fica "falhou" e pode ser apagada (FR-DLV-003).
    jest.useFakeTimers({ doNotFake: ['setImmediate'] });
    sendImage('bia', IMAGE, '');
    await flushPromises();
    jest.advanceTimersByTime(15000);
    jest.useRealTimers();
    const [entry] = getOutboxState().entries;
    expect(entry?.status).toBe('failed');
    expect(entry?.canDelete).toBe(true);

    discardMessage(entry?.item.id ?? '');
    setConnected(true);
    await flushPromises();

    expect(getOutboxState().entries).toEqual([]);
    expect(databaseMock.update).not.toHaveBeenCalled();
  });

  it('should reject a caption over 1000 characters before queueing it', () => {
    expect(() => sendImage('bia', IMAGE, 'a'.repeat(1001))).toThrow(
      'A legenda pode ter no máximo 1000 caracteres.',
    );
    expect(getOutboxState().entries).toEqual([]);
  });
});

describe('signing out with a pending image (BR-ATT-008)', () => {
  beforeEach(() => setConnected(false));

  it('should return the caption when the image was the last pending message', async () => {
    sendMessage('bia', 'oi');
    sendImage('bia', IMAGE, 'praia');
    await flushPromises();

    signOutAndBackIn('ana');

    expect(getOutboxState().entries).toEqual([]);
    await expect(takeReturnedText('bia', false)).resolves.toBe('praia');
  });

  it('should return nothing when the last pending message was an image without caption', async () => {
    sendMessage('bia', 'oi');
    sendImage('bia', IMAGE, '');
    await flushPromises();

    signOutAndBackIn('ana');

    await expect(takeReturnedText('bia', false)).resolves.toBeNull();
  });

  it('should return the last text when it came after the image', async () => {
    sendImage('bia', IMAGE, 'praia');
    sendMessage('bia', 'oi');
    await flushPromises();

    signOutAndBackIn('ana');

    await expect(takeReturnedText('bia', false)).resolves.toBe('oi');
  });

  it('should never send the pending image after signing back in', async () => {
    sendImage('bia', IMAGE, 'praia');
    await flushPromises();

    signOutAndBackIn('ana');
    setConnected(true);
    await flushPromises();

    expect(databaseMock.update).not.toHaveBeenCalled();
    expect(getSessionImage('ana_bia', `m${mockNextId}`)).toBeUndefined();
  });

  it('should return nothing when the image reached the server before signing out', async () => {
    sendImage('bia', IMAGE, 'praia');
    await flushPromises();
    mockData[`messages/ana_bia/m${mockNextId}`] = {
      type: 'image',
      senderUid: 'ana',
      text: 'praia',
      image: { thumbnail: IMAGE.thumbnail, width: 1024, height: 768 },
      createdAt: 5,
    };

    signOutAndBackIn('ana');
    setConnected(true);

    await expect(takeReturnedText('bia', false)).resolves.toBeNull();
  });
});
