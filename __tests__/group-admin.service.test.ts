import { get, update } from 'firebase/database';
import {
  addGroupMembers,
  promoteGroupMember,
  removeGroupMember,
  renameGroup,
} from '../src/modules/groups/group-admin.service';
import {
  buildAddMembersUpdate,
  buildPromoteMemberUpdate,
  buildRemoveMemberUpdate,
  buildRenameGroupUpdate,
} from '../src/modules/groups/group.writes';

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
const valueSnapshot = (value: unknown) => ({ val: () => value });

const denied = () =>
  Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' });

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: jest.fn(),
  set: jest.fn(async () => undefined),
  update: jest.fn(async () => undefined),
  onValue: jest.fn(() => () => undefined),
  query: (path: string) => ({ path }),
  orderByChild: () => ({}),
  limitToLast: () => ({}),
  startAt: () => ({}),
  endAt: () => ({}),
  increment: (delta: number) => ({ increment: delta }),
  serverTimestamp: () => 'TS',
  push: jest.fn((path: string) => ({ key: `${path}-key` })),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: jest.fn(),
  retryIfMyNameWasStale: jest.fn(),
}));

const getMock = get as jest.Mock;
const updateMock = update as jest.Mock;

const ADMIN_GROUP = {
  ana: { role: 'admin', joinedAt: 1 },
  bia: { role: 'member', joinedAt: 1 },
  caio: { role: 'member', joinedAt: 1 },
  davi: { role: 'member', joinedAt: 1, leftAt: 5 },
};

/** `get` por caminho: a lista de membros e o nome do grupo. */
function serve(
  ...memberStates: Record<string, unknown>[]
): void {
  const queue = [...memberStates];
  getMock.mockImplementation(async (path: string) => {
    if (path === 'chats/G1/name') {
      return valueSnapshot('Projeto');
    }
    const next = queue.length > 1 ? queue.shift() : queue[0];
    return listSnapshot(next ?? {});
  });
}

beforeEach(() => jest.clearAllMocks());

describe('buildAddMembersUpdate (W21)', () => {
  it('should write one entry and one memberAdded per person, previews to the last message and the group name for the new ones', () => {
    const changes = buildAddMembersUpdate({
      groupId: 'G1',
      myUid: 'ana',
      groupName: 'Projeto',
      people: [
        { uid: 'davi', name: 'Davi', messageId: 'm1' },
        { uid: 'eva', messageId: 'm2' },
      ],
      otherActiveUids: ['bia'],
    });
    expect(changes['chatMembers/G1/davi']).toEqual({
      role: 'member',
      joinedAt: 'TS',
      name: 'Davi',
    });
    expect(changes['chatMembers/G1/eva']).toEqual({
      role: 'member',
      joinedAt: 'TS',
    });
    expect(changes['messages/G1/m1']).toEqual({
      senderUid: 'ana',
      type: 'system',
      event: 'memberAdded',
      targetUid: 'davi',
      createdAt: 'TS',
    });
    for (const owner of ['ana', 'bia', 'davi', 'eva']) {
      expect(changes[`conversations/${owner}/G1/lastMessageId`]).toBe('m2');
    }
    expect(changes['conversations/ana/G1/unreadCount']).toBe(0);
    expect(changes['conversations/bia/G1/unreadCount']).toEqual({
      increment: 1,
    });
    expect(changes['conversations/eva/G1/name']).toBe('Projeto');
    expect(changes['conversations/bia/G1/name']).toBeUndefined();
  });
});

describe('buildRemoveMemberUpdate (W22)', () => {
  it('should set leftAt and give the removed member the preview of the removal', () => {
    const changes = buildRemoveMemberUpdate({
      groupId: 'G1',
      messageId: 'm1',
      myUid: 'ana',
      targetUid: 'caio',
      otherActiveUids: ['bia'],
    });
    expect(changes['chatMembers/G1/caio/leftAt']).toBe('TS');
    expect(changes['messages/G1/m1']).toMatchObject({
      event: 'memberRemoved',
      targetUid: 'caio',
    });
    expect(changes['conversations/caio/G1/unreadCount']).toEqual({
      increment: 1,
    });
    expect(changes['conversations/bia/G1/lastMessageId']).toBe('m1');
  });
});

describe('buildPromoteMemberUpdate (W25)', () => {
  it('should turn the role into admin with adminPromoted', () => {
    const changes = buildPromoteMemberUpdate({
      groupId: 'G1',
      messageId: 'm1',
      myUid: 'ana',
      targetUid: 'bia',
      otherActiveUids: ['caio'],
    });
    expect(changes['chatMembers/G1/bia/role']).toBe('admin');
    expect(changes['messages/G1/m1']).toMatchObject({
      event: 'adminPromoted',
      targetUid: 'bia',
    });
    expect(changes['conversations/bia/G1/lastMessageId']).toBe('m1');
    expect(changes['conversations/caio/G1/lastMessageId']).toBe('m1');
  });
});

describe('buildRenameGroupUpdate (W24)', () => {
  it('should write the name in chats, in the message and in every active summary', () => {
    const changes = buildRenameGroupUpdate({
      groupId: 'G1',
      messageId: 'm1',
      myUid: 'ana',
      name: 'Projeto 2027',
      otherActiveUids: ['bia'],
    });
    expect(changes['chats/G1/name']).toBe('Projeto 2027');
    expect(changes['messages/G1/m1']).toEqual({
      senderUid: 'ana',
      type: 'system',
      event: 'groupRenamed',
      name: 'Projeto 2027',
      createdAt: 'TS',
    });
    expect(changes['conversations/ana/G1/name']).toBe('Projeto 2027');
    expect(changes['conversations/bia/G1/name']).toBe('Projeto 2027');
  });
});

describe('admin actions (BR-GRP-017, races of STEP-GRP-05)', () => {
  it('should refuse with "not admin" when I am only a member', async () => {
    serve(ADMIN_GROUP);
    await expect(removeGroupMember('bia', 'G1', 'caio')).rejects.toMatchObject(
      { code: 'not-group-admin' },
    );
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('should refuse with "not admin" when the list is denied (I was removed)', async () => {
    getMock.mockRejectedValue(denied());
    await expect(renameGroup('ana', 'G1', 'Novo')).rejects.toMatchObject({
      code: 'not-group-admin',
    });
  });

  it('should remove an active member in one update', async () => {
    serve(ADMIN_GROUP);
    await expect(removeGroupMember('ana', 'G1', 'caio')).resolves.toEqual({
      kind: 'saved',
      count: 1,
    });
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock.mock.calls[0][1]['chatMembers/G1/caio/leftAt']).toBe(
      'TS',
    );
  });

  it('should do nothing when the member already left (S-GRP-8)', async () => {
    serve(ADMIN_GROUP);
    await expect(removeGroupMember('ana', 'G1', 'davi')).resolves.toEqual({
      kind: 'unchanged',
    });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('should re-read after a denial and stop without error when the target left meanwhile', async () => {
    serve(ADMIN_GROUP, {
      ...ADMIN_GROUP,
      caio: { role: 'member', joinedAt: 1, leftAt: 7 },
    });
    updateMock.mockRejectedValueOnce(denied());
    await expect(removeGroupMember('ana', 'G1', 'caio')).resolves.toEqual({
      kind: 'unchanged',
    });
    expect(updateMock).toHaveBeenCalledTimes(1);
  });

  it('should say "not admin" when the re-read shows another admin removed me', async () => {
    serve(ADMIN_GROUP, {
      ...ADMIN_GROUP,
      ana: { role: 'admin', joinedAt: 1, leftAt: 7 },
    });
    updateMock.mockRejectedValueOnce(denied());
    await expect(promoteGroupMember('ana', 'G1', 'bia')).rejects.toMatchObject(
      { code: 'not-group-admin' },
    );
  });

  it('should fail after a second denial', async () => {
    serve(ADMIN_GROUP);
    updateMock.mockRejectedValue(denied());
    await expect(promoteGroupMember('ana', 'G1', 'bia')).rejects.toThrow(
      'PERMISSION_DENIED',
    );
    expect(updateMock).toHaveBeenCalledTimes(2);
    updateMock.mockReset();
  });

  it('should not promote who is already an admin (S-GRP-1)', async () => {
    serve({ ...ADMIN_GROUP, bia: { role: 'admin', joinedAt: 1 } });
    await expect(promoteGroupMember('ana', 'G1', 'bia')).resolves.toEqual({
      kind: 'unchanged',
    });
  });

  it('should not rename to the current name', async () => {
    serve(ADMIN_GROUP);
    await expect(renameGroup('ana', 'G1', 'Projeto')).resolves.toEqual({
      kind: 'unchanged',
    });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('should rename with the name in every active summary', async () => {
    serve(ADMIN_GROUP);
    await renameGroup('ana', 'G1', 'Projeto 2027');
    const changes = updateMock.mock.calls[0][1];
    expect(changes['conversations/caio/G1/name']).toBe('Projeto 2027');
    expect(changes['conversations/davi/G1/name']).toBeUndefined();
  });

  it('should add only who is not active, counting the ones added', async () => {
    serve(ADMIN_GROUP);
    await expect(
      addGroupMembers('ana', 'G1', [{ uid: 'bia' }, { uid: 'davi' }]),
    ).resolves.toEqual({ kind: 'saved', count: 1 });
    const changes = updateMock.mock.calls[0][1];
    expect(changes['chatMembers/G1/davi']).toEqual({
      role: 'member',
      joinedAt: 'TS',
    });
    expect(changes['chatMembers/G1/bia']).toBeUndefined();
    expect(changes['conversations/davi/G1/name']).toBe('Projeto');
  });

  it('should do nothing when everyone chosen is already active (§9)', async () => {
    serve(ADMIN_GROUP);
    await expect(
      addGroupMembers('ana', 'G1', [{ uid: 'bia' }]),
    ).resolves.toEqual({ kind: 'unchanged' });
  });

  it('should refuse going over 20 active members (BR-GRP-001)', async () => {
    const full: Record<string, unknown> = { ana: { role: 'admin', joinedAt: 1 } };
    for (let memberIndex = 0; memberIndex < 19; memberIndex += 1) {
      full[`m${memberIndex}`] = { role: 'member', joinedAt: 1 };
    }
    serve(full);
    await expect(
      addGroupMembers('ana', 'G1', [{ uid: 'new' }]),
    ).rejects.toMatchObject({
      code: 'validation',
      message: 'Um grupo pode ter no máximo 20 membros.',
    });
  });
});
