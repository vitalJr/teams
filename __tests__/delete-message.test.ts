import { writeDeleteForAll } from '../src/modules/chat/delete-message';

const mockUpdate = jest.fn(
  async (_path: string, _value: Record<string, unknown>): Promise<void> =>
    undefined,
);
/** Valores lidos por `get`, por caminho (a releitura depois da recusa). */
let mockStored: Record<string, unknown> = {};
const mockReadActiveRecipients = jest.fn(
  async (_uid: string, _groupId: string): Promise<string[] | null> => [
    'ana',
    'bia',
  ],
);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  update: (path: string, value: Record<string, unknown>) =>
    mockUpdate(path, value),
  get: async (path: string) => ({ val: () => mockStored[path] ?? null }),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/groups/group.service', () => ({
  readActiveRecipients: (uid: string, groupId: string) =>
    mockReadActiveRecipients(uid, groupId),
}));

const permissionDenied = () =>
  Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' });

const MINUTE = 60 * 1000;
const SERVER_NOW = 100 * MINUTE;
const STORED_IMAGE = {
  senderUid: 'me',
  type: 'image',
  text: '',
  createdAt: SERVER_NOW - MINUTE,
};

const INPUT = {
  uid: 'me',
  chatId: 'G1',
  message: {
    id: 'm1',
    senderUid: 'me',
    type: 'image',
    createdAt: SERVER_NOW - MINUTE,
  },
  isLast: true,
  recipients: ['ana', 'bia'],
  serverNow: () => SERVER_NOW,
};

const writtenKeys = (callIndex: number) =>
  Object.keys(mockUpdate.mock.calls[callIndex]?.[1] ?? {});

const previewOwners = (callIndex: number) => [
  ...new Set(
    writtenKeys(callIndex)
      .filter(key => key.startsWith('conversations/'))
      .map(key => key.split('/')[1]),
  ),
];

beforeEach(() => {
  mockUpdate.mockReset();
  mockReadActiveRecipients.mockClear();
  mockStored = {
    'messages/G1/m1': STORED_IMAGE,
    'conversations/me/G1/lastMessageId': 'm1',
  };
});

describe('writeDeleteForAll (W15)', () => {
  it('should write the message, the attachment and every preview in a single update at the root', async () => {
    await writeDeleteForAll(INPUT);

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate.mock.calls[0]?.[0]).toBe('');
    expect(writtenKeys(0)).toEqual([
      'messages/G1/m1',
      'attachments/G1/m1',
      'conversations/me/G1/lastMessage',
      'conversations/me/G1/lastMessageType',
      'conversations/ana/G1/lastMessage',
      'conversations/ana/G1/lastMessageType',
      'conversations/bia/G1/lastMessage',
      'conversations/bia/G1/lastMessageType',
    ]);
  });

  it('should not touch the previews when the message is not the last', async () => {
    await writeDeleteForAll({ ...INPUT, isLast: false });

    expect(previewOwners(0)).toEqual([]);
  });

  it('should retry once with the previews of every current active member when my summary still points to it', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());
    mockReadActiveRecipients.mockResolvedValueOnce(['bia']);

    await writeDeleteForAll(INPUT);

    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(previewOwners(1)).toEqual(['me', 'bia']);
  });

  it('should retry once without previews when my summary moved to a newer message (race)', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());
    mockStored['conversations/me/G1/lastMessageId'] = 'm2';

    await writeDeleteForAll(INPUT);

    expect(writtenKeys(1)).toEqual(['messages/G1/m1', 'attachments/G1/m1']);
  });

  it('should retry with the 1:1 partner preview when the summary was not loaded yet', async () => {
    mockUpdate.mockRejectedValueOnce(permissionDenied());
    mockStored = {
      'messages/ana_me/m1': { ...STORED_IMAGE, type: 'text', text: 'oi' },
      'conversations/me/ana_me/lastMessageId': 'm1',
    };

    await writeDeleteForAll({
      ...INPUT,
      chatId: 'ana_me',
      message: { ...INPUT.message, type: 'text' },
      isLast: false,
      recipients: ['ana'],
    });

    expect(previewOwners(1)).toEqual(['me', 'ana']);
  });

  it('should not retry when the 60 minutes passed (one write only)', async () => {
    mockUpdate.mockRejectedValue(permissionDenied());

    await expect(
      writeDeleteForAll({
        ...INPUT,
        serverNow: () => SERVER_NOW + 60 * MINUTE,
      }),
    ).rejects.toThrow('permission_denied');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('should not retry when I am no longer an active member', async () => {
    mockUpdate.mockRejectedValue(permissionDenied());
    mockReadActiveRecipients.mockResolvedValueOnce(null);

    await expect(writeDeleteForAll(INPUT)).rejects.toThrow('permission_denied');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('should not retry a message that is already deleted', async () => {
    mockUpdate.mockRejectedValue(permissionDenied());
    mockStored['messages/G1/m1'] = { ...STORED_IMAGE, deletedAt: SERVER_NOW };

    await expect(writeDeleteForAll(INPUT)).rejects.toThrow('permission_denied');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('should fail when the single retry is also denied', async () => {
    mockUpdate.mockRejectedValue(permissionDenied());

    await expect(writeDeleteForAll(INPUT)).rejects.toThrow('permission_denied');
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it('should not retry an error that is not a denial', async () => {
    mockUpdate.mockRejectedValueOnce(new Error('network'));

    await expect(writeDeleteForAll(INPUT)).rejects.toThrow('network');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });
});
