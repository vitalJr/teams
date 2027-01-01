import { get, onValue, push, update } from 'firebase/database';
import {
  getMyProfile,
  retryIfMyNameWasStale,
} from '../src/modules/auth/auth.service';
import {
  buildGroupSendUpdate,
  createGroup,
  leaveGroup,
  newGroupId,
  readMyActiveGroupIds,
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
  push: jest.fn((path: string) => ({ key: `${path}-key` })),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: jest.fn(async () => ({ name: 'Ana Souza' })),
  retryIfMyNameWasStale: jest.fn(async (error: unknown) => {
    throw error;
  }),
}));

const getMock = get as jest.Mock;
const updateMock = update as jest.Mock;
const onValueMock = onValue as unknown as jest.Mock;
const pushMock = push as unknown as jest.Mock;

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
      'typing/G1/ana': null,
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

  it('should never write the group name', () => {
    const paths = Object.keys(
      buildGroupSendUpdate({
        groupId: 'G1',
        messageId: 'm1',
        myUid: 'ana',
        recipients: ['bia'],
        text: 'Oi',
      }),
    );

    expect(paths.filter(path => path.endsWith('/name'))).toEqual([]);
  });

  it('should remove only my own typing entry in the same update (W27)', () => {
    const changes = buildGroupSendUpdate({
      groupId: 'G1',
      messageId: 'm1',
      myUid: 'ana',
      recipients: ['bia', 'caio'],
      text: '',
      image: { thumbnail: 'thumb', width: 10, height: 20, fullImage: 'full' },
    });

    expect(
      Object.entries(changes).filter(([path]) => path.startsWith('typing/')),
    ).toEqual([['typing/G1/ana', null]]);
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

describe('W12 com menções (STEP-MEN-01, BR-MEN-004)', () => {
  const base = { groupId: 'G1', messageId: 'm1', myUid: 'ana', recipients: ['bia', 'dan'] };

  it('should write the mentions map in the text message', () => {
    const changes = buildGroupSendUpdate({
      ...base,
      text: '@Bia pode revisar?',
      mentions: { bia: 'Bia' },
    });

    expect(changes['messages/G1/m1']).toEqual({
      type: 'text',
      senderUid: 'ana',
      text: '@Bia pode revisar?',
      mentions: { bia: 'Bia' },
      createdAt: 'TS',
    });
  });

  it('should not write mentions when there are none (old shape)', () => {
    const changes = buildGroupSendUpdate({ ...base, text: 'Oi' });

    expect(changes['messages/G1/m1']).not.toHaveProperty('mentions');
  });

  it('should keep the preview as the text as written, without highlight data', () => {
    const changes = buildGroupSendUpdate({
      ...base,
      text: '@Bia pode revisar?',
      mentions: { bia: 'Bia' },
    });

    expect(changes['conversations/dan/G1/lastMessage']).toBe('@Bia pode revisar?');
  });

  it('should drop the mention of a member who left when the retry rereads the members (§9)', async () => {
    updateMock.mockRejectedValueOnce(denied());
    getMock.mockResolvedValueOnce(
      listSnapshot({ ana: MEMBERS.ana, dan: { role: 'member', joinedAt: 2 } }),
    );

    await writeGroupMessage(
      { groupId: 'G1', messageId: 'm1', myUid: 'ana', text: '@Bia e @Dan', mentions: { bia: 'Bia', dan: 'Dan' } },
      ['bia', 'dan'],
    );

    expect(updateMock.mock.calls[1][1]['messages/G1/m1'].mentions).toEqual({ dan: 'Dan' });
  });

  it('should send without the mentions field when no mentioned member is still active', async () => {
    updateMock.mockRejectedValueOnce(denied());
    getMock.mockResolvedValueOnce(listSnapshot({ ana: MEMBERS.ana }));

    await writeGroupMessage(
      { groupId: 'G1', messageId: 'm1', myUid: 'ana', text: '@Bia oi', mentions: { bia: 'Bia' } },
      ['bia'],
    );

    expect(updateMock.mock.calls[1][1]['messages/G1/m1']).not.toHaveProperty('mentions');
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

describe('newGroupId (W20, G2)', () => {
  it('should use the push key of chats with every "_" turned into "-"', () => {
    pushMock.mockReturnValueOnce({ key: '-Nab_cd_EFghijklmnop' });
    expect(newGroupId()).toBe('-Nab-cd-EFghijklmnop');
    expect(pushMock).toHaveBeenCalledWith('chats');
  });
});

describe('createGroup (W20)', () => {
  const input = {
    myUid: 'ana',
    groupId: 'G1',
    name: 'Projeto',
    members: [{ uid: 'bia', name: 'Bia Lima' }, { uid: 'caio' }],
  };

  it('should write the whole creation in one update with my profile name', async () => {
    await createGroup(input);

    expect(updateMock).toHaveBeenCalledTimes(1);
    const changes = updateMock.mock.calls[0][1];
    expect(changes['chatMembers/G1/ana']).toEqual({
      role: 'admin',
      joinedAt: 'TS',
      name: 'Ana Souza',
    });
    expect(changes['messages/G1/messages/G1-key']).toMatchObject({
      event: 'groupCreated',
    });
    expect(changes['conversations/caio/G1']).toMatchObject({ unreadCount: 1 });
  });

  it('should write again with the fresh name when mine was stale', async () => {
    updateMock.mockRejectedValueOnce(denied());
    (retryIfMyNameWasStale as jest.Mock).mockImplementationOnce(
      async (_staleError, _usedProfile, write) => write({ name: 'Ana Lima' }),
    );

    await createGroup(input);

    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(updateMock.mock.calls[1][1]['chatMembers/G1/ana'].name).toBe(
      'Ana Lima',
    );
  });

  it('should fail when the rules deny it for another reason', async () => {
    updateMock.mockRejectedValueOnce(denied());
    await expect(createGroup(input)).rejects.toThrow('PERMISSION_DENIED');
    expect(getMyProfile).toHaveBeenCalled();
  });
});

describe('leaveGroup (W23)', () => {
  it('should promote the oldest active member when I am the last admin', async () => {
    getMock.mockResolvedValueOnce(
      listSnapshot({
        ana: { role: 'admin', joinedAt: 1 },
        bia: { role: 'member', joinedAt: 9 },
        caio: { role: 'member', joinedAt: 5 },
      }),
    );

    await leaveGroup('ana', 'G1');

    const changes = updateMock.mock.calls[0][1];
    expect(changes['chatMembers/G1/ana/leftAt']).toBe('TS');
    expect(changes['chatMembers/G1/caio/role']).toBe('admin');
    expect(changes['conversations/bia/G1/unreadCount']).toEqual({
      increment: 1,
    });
  });

  it('should not promote anyone when another admin is active', async () => {
    getMock.mockResolvedValueOnce(
      listSnapshot({
        ana: { role: 'admin', joinedAt: 1 },
        bia: { role: 'admin', joinedAt: 2 },
      }),
    );

    await leaveGroup('ana', 'G1');

    const changes = updateMock.mock.calls[0][1];
    expect(Object.keys(changes).filter(path => path.endsWith('/role'))).toEqual(
      [],
    );
  });

  it('should read the members again and retry once when the rules deny it', async () => {
    getMock
      .mockResolvedValueOnce(listSnapshot(MEMBERS))
      .mockResolvedValueOnce(
        listSnapshot({
          ...MEMBERS,
          bia: { role: 'member', joinedAt: 1, leftAt: 7 },
        }),
      );
    updateMock.mockRejectedValueOnce(denied());

    await leaveGroup('ana', 'G1');

    expect(updateMock).toHaveBeenCalledTimes(2);
    const retried = updateMock.mock.calls[1][1];
    expect(retried['conversations/bia/G1/unreadCount']).toBeUndefined();
  });

  it('should refuse when I am no longer an active member', async () => {
    getMock.mockRejectedValueOnce(denied());
    await expect(leaveGroup('ana', 'G1')).rejects.toThrow(
      'Você não faz mais parte deste grupo.',
    );
    expect(updateMock).not.toHaveBeenCalled();
  });
});

describe('readMyActiveGroupIds (W2, BR-PRF-006)', () => {
  afterEach(() => getMock.mockReset());

  it('should keep only groups where my entry is readable and has no leftAt', async () => {
    getMock.mockImplementation(async (path: string) => {
      const values: Record<string, unknown> = {
        'conversations/ana': {
          ana_bia: { lastMessage: 'oi' },
          G1: { name: 'Ativo' },
          G2: { name: 'Saí' },
          G3: { name: 'Sem entrada' },
        },
        'chatMembers/G1/ana': { role: 'member', joinedAt: 1 },
        'chatMembers/G2/ana': { role: 'member', joinedAt: 1, leftAt: 4 },
      };
      if (path === 'chatMembers/G3/ana') {
        throw denied();
      }
      return { val: () => values[path] ?? null };
    });

    await expect(readMyActiveGroupIds('ana')).resolves.toEqual(['G1']);
    expect(getMock).not.toHaveBeenCalledWith('chatMembers/ana_bia/ana');
  });

  it('should return no groups without summaries', async () => {
    getMock.mockResolvedValueOnce({ val: () => null });
    await expect(readMyActiveGroupIds('ana')).resolves.toEqual([]);
  });
});

describe('W12 com marca de menção (STEP-MEN-02, BR-MEN-007)', () => {
  const base = { groupId: 'G1', messageId: 'm1', myUid: 'ana', recipients: ['bia', 'dan'] };

  it('should mark only the summary of the mentioned recipient, with my uid', () => {
    const changes = buildGroupSendUpdate({
      ...base,
      text: '@Bia pode revisar?',
      mentions: { bia: 'Bia' },
    });

    expect(changes['conversations/bia/G1/lastMentionAt']).toBe('TS');
    expect(changes['conversations/bia/G1/lastMentionBy']).toBe('ana');
    expect(changes).not.toHaveProperty('conversations/dan/G1/lastMentionAt');
    expect(changes).not.toHaveProperty('conversations/dan/G1/lastMentionBy');
  });

  it('should mark each mentioned recipient once, never my own summary', () => {
    const changes = buildGroupSendUpdate({
      ...base,
      text: '@Bia e @Dan',
      mentions: { bia: 'Bia', dan: 'Dan' },
    });
    const markPaths = Object.keys(changes).filter(path => path.endsWith('/lastMentionBy'));

    expect(markPaths.sort()).toEqual([
      'conversations/bia/G1/lastMentionBy',
      'conversations/dan/G1/lastMentionBy',
    ]);
  });

  it('should not write a mark for a mention of someone who is not a recipient', () => {
    const changes = buildGroupSendUpdate({
      ...base,
      text: '@Caio oi',
      mentions: { caio: 'Caio' },
    });

    expect(Object.keys(changes).some(path => path.includes('lastMention'))).toBe(false);
  });

  it('should not write a mark on a message without mentions', () => {
    const changes = buildGroupSendUpdate({ ...base, text: 'Oi' });

    expect(Object.keys(changes).some(path => path.includes('lastMention'))).toBe(false);
  });
});
