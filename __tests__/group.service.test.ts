import { get, onValue, update } from 'firebase/database';
import {
  buildGroupSendUpdate,
  GROUP_PAGE_SIZE,
  LEFT_WINDOW_SIZE,
  loadOlderGroupMessages,
  readActiveRecipients,
  readGroupMember,
  subscribeGroupMessages,
  writeGroupMessage,
} from '../src/modules/groups/group.service';

/** Snapshot de lista: `forEach` nos filhos, como o SDK. */
const listSnapshot = (children: Record<string, unknown>) => ({
  size: Object.keys(children).length,
  val: () => children,
  forEach: (visit: (child: unknown) => boolean | void) => {
    Object.entries(children).forEach(([key, value]) =>
      visit({ key, val: () => value, ref: { toString: () => key } }),
    );
    return false;
  },
});

const denied = () =>
  Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' });

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: jest.fn(),
  set: jest.fn(async () => undefined),
  update: jest.fn(async () => undefined),
  onValue: jest.fn(() => () => undefined),
  query: (path: string, ...constraints: unknown[]) => ({ path, constraints }),
  orderByChild: (field: string) => ({ orderByChild: field }),
  limitToLast: (limit: number) => ({ limitToLast: limit }),
  startAt: (value: number) => ({ startAt: value }),
  endAt: (value: number, key?: string) => ({ endAt: [value, key] }),
  increment: (delta: number) => ({ increment: delta }),
  serverTimestamp: () => 'TS',
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const getMock = get as jest.Mock;
const updateMock = update as jest.Mock;
const onValueMock = onValue as unknown as jest.Mock;

const MEMBERS = {
  ana: { role: 'admin', joinedAt: 1 },
  bia: { role: 'member', joinedAt: 1 },
  caio: { role: 'member', joinedAt: 1, leftAt: 5 },
};

beforeEach(() => jest.clearAllMocks());

describe('buildGroupSendUpdate (W12)', () => {
  it('should write the message, my summary and +1 unread for each active member', () => {
    expect(
      buildGroupSendUpdate({
        groupId: 'G1',
        messageId: 'm1',
        myUid: 'ana',
        recipients: ['bia'],
        text: 'Oi',
      }),
    ).toEqual({
      'messages/G1/m1': {
        type: 'text',
        senderUid: 'ana',
        text: 'Oi',
        createdAt: 'TS',
      },
      'conversations/ana/G1/lastMessageId': 'm1',
      'conversations/ana/G1/lastMessage': 'Oi',
      'conversations/ana/G1/lastMessageType': 'text',
      'conversations/ana/G1/lastSenderUid': 'ana',
      'conversations/ana/G1/updatedAt': 'TS',
      'conversations/ana/G1/unreadCount': 0,
      'conversations/bia/G1/lastMessageId': 'm1',
      'conversations/bia/G1/lastMessage': 'Oi',
      'conversations/bia/G1/lastMessageType': 'text',
      'conversations/bia/G1/lastSenderUid': 'ana',
      'conversations/bia/G1/updatedAt': 'TS',
      'conversations/bia/G1/unreadCount': { increment: 1 },
    });
  });

  it('should write the image, its attachment and the caption as preview (W13 in a group)', () => {
    const changes = buildGroupSendUpdate({
      groupId: 'G1',
      messageId: 'm1',
      myUid: 'ana',
      recipients: ['bia'],
      text: '',
      image: { thumbnail: 'thumb', width: 10, height: 20, fullImage: 'full' },
    });

    expect(changes['messages/G1/m1']).toEqual({
      type: 'image',
      senderUid: 'ana',
      image: { thumbnail: 'thumb', width: 10, height: 20 },
      createdAt: 'TS',
    });
    expect(changes['attachments/G1/m1']).toBe('full');
    expect(changes['conversations/bia/G1/lastMessageType']).toBe('image');
  });

  it('should never write typing nor the group name', () => {
    const paths = Object.keys(
      buildGroupSendUpdate({
        groupId: 'G1',
        messageId: 'm1',
        myUid: 'ana',
        recipients: ['bia'],
        text: 'Oi',
      }),
    );

    expect(
      paths.filter(path => path.includes('typing') || path.endsWith('/name')),
    ).toEqual([]);
  });
});

describe('readActiveRecipients', () => {
  it('should return the other active members, without who left', async () => {
    getMock.mockResolvedValueOnce(listSnapshot(MEMBERS));

    expect(await readActiveRecipients('ana', 'G1')).toEqual(['bia']);
  });

  it('should return null when I left the group', async () => {
    getMock.mockResolvedValueOnce(listSnapshot(MEMBERS));

    expect(await readActiveRecipients('caio', 'G1')).toBeNull();
  });

  it('should return null when the rules deny the list (removed)', async () => {
    getMock.mockRejectedValueOnce(denied());

    expect(await readActiveRecipients('ana', 'G1')).toBeNull();
  });
});

describe('writeGroupMessage', () => {
  const input = { groupId: 'G1', messageId: 'm1', myUid: 'ana', text: 'Oi' };

  it('should refuse with the left-group reason when I am not active (§25.4)', async () => {
    await expect(writeGroupMessage(input, null)).rejects.toMatchObject({
      code: 'message-not-allowed',
      message: 'Não foi possível enviar. Você não faz mais parte deste grupo.',
    });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('should write once with the given recipients', async () => {
    await writeGroupMessage(input, ['bia']);

    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it('should read the members again and retry once with the same id when denied', async () => {
    updateMock.mockRejectedValueOnce(denied());
    getMock.mockResolvedValueOnce(
      listSnapshot({ ana: MEMBERS.ana, dan: { role: 'member', joinedAt: 2 } }),
    );

    await writeGroupMessage(input, ['bia']);

    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(updateMock.mock.calls[1][1]).toHaveProperty(
      'conversations/dan/G1/unreadCount',
    );
    expect(updateMock.mock.calls[1][1]).not.toHaveProperty(
      'conversations/bia/G1/unreadCount',
    );
  });

  it('should refuse for good when the retry finds I was removed', async () => {
    updateMock.mockRejectedValueOnce(denied());
    getMock.mockRejectedValueOnce(denied());

    await expect(writeGroupMessage(input, ['bia'])).rejects.toMatchObject({
      code: 'message-not-allowed',
    });
  });
});

describe('subscribeGroupMessages ("Leituras do grupo no app")', () => {
  it('should ask an active member for the last 50 from the window start', () => {
    subscribeGroupMessages('G1', { start: 100 }, jest.fn(), jest.fn());

    expect(onValueMock.mock.calls[0][0]).toEqual({
      path: 'messages/G1',
      constraints: [
        { orderByChild: 'createdAt' },
        { startAt: 100 },
        { limitToLast: GROUP_PAGE_SIZE },
      ],
    });
  });

  it('should ask who left for the last 100 up to leftAt (Q-DM-5 = a)', () => {
    subscribeGroupMessages(
      'G1',
      { start: 100, leftAt: 500 },
      jest.fn(),
      jest.fn(),
    );

    expect(onValueMock.mock.calls[0][0]).toEqual({
      path: 'messages/G1',
      constraints: [
        { orderByChild: 'createdAt' },
        { startAt: 100 },
        { endAt: [500, undefined] },
        { limitToLast: LEFT_WINDOW_SIZE },
      ],
    });
  });
});

describe('loadOlderGroupMessages', () => {
  it('should never ask for messages before the window start (BR-GRP-003)', async () => {
    getMock.mockResolvedValueOnce(listSnapshot({}));

    await loadOlderGroupMessages('G1', 100, { id: 'm9', createdAt: 900 });

    expect(getMock.mock.calls[0][0]).toEqual({
      path: 'messages/G1',
      constraints: [
        { orderByChild: 'createdAt' },
        { startAt: 100 },
        { endAt: [900, 'm9'] },
        { limitToLast: GROUP_PAGE_SIZE + 1 },
      ],
    });
  });
});

describe('readGroupMember', () => {
  it('should return null when the entry cannot be read (Q-DM-8 = B)', async () => {
    getMock.mockRejectedValueOnce(denied());

    expect(await readGroupMember('G1', 'dan')).toBeNull();
  });

  it('should parse a readable entry', async () => {
    getMock.mockResolvedValueOnce({
      val: () => ({ role: 'member', joinedAt: 1, name: 'Bia' }),
    });

    expect(await readGroupMember('G1', 'bia')).toEqual({
      id: 'bia',
      role: 'member',
      joinedAt: 1,
      name: 'Bia',
    });
  });
});
