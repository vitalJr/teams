import {
  buildCreateGroupUpdate,
  buildLeaveGroupUpdate,
  groupNameCopiesUpdate,
} from '../src/modules/groups/group.writes';

jest.mock('firebase/database', () => ({
  increment: (delta: number) => ({ increment: delta }),
  serverTimestamp: () => 'TS',
}));

const systemSummary = (unreadCount: number) => ({
  lastMessageId: 'm0',
  lastMessage: '',
  lastMessageType: 'system',
  lastSenderUid: 'ana',
  updatedAt: 'TS',
  unreadCount,
  name: 'Projeto',
});

describe('buildCreateGroupUpdate (W20)', () => {
  it('should write the group, the entries, groupCreated and every summary in one map', () => {
    expect(
      buildCreateGroupUpdate({
        groupId: 'G1',
        messageId: 'm0',
        myUid: 'ana',
        myName: 'Ana Souza',
        name: 'Projeto',
        members: [
          { uid: 'bia', name: 'Bia Lima' },
          { uid: 'caio', name: 'Caio Reis' },
        ],
      }),
    ).toEqual({
      'chats/G1': { name: 'Projeto', createdAt: 'TS', createdBy: 'ana' },
      'chatMembers/G1/ana': {
        role: 'admin',
        joinedAt: 'TS',
        name: 'Ana Souza',
      },
      'chatMembers/G1/bia': {
        role: 'member',
        joinedAt: 'TS',
        name: 'Bia Lima',
      },
      'chatMembers/G1/caio': {
        role: 'member',
        joinedAt: 'TS',
        name: 'Caio Reis',
      },
      'messages/G1/m0': {
        senderUid: 'ana',
        type: 'system',
        event: 'groupCreated',
        createdAt: 'TS',
      },
      'conversations/ana/G1': systemSummary(0),
      'conversations/bia/G1': systemSummary(1),
      'conversations/caio/G1': systemSummary(1),
    });
  });

  it('should leave the entry without a name copy when the public name was not read', () => {
    const changes = buildCreateGroupUpdate({
      groupId: 'G1',
      messageId: 'm0',
      myUid: 'ana',
      myName: 'Ana Souza',
      name: 'Projeto',
      members: [{ uid: 'bia' }, { uid: 'caio', name: '' }],
    });
    expect(changes['chatMembers/G1/bia']).toEqual({
      role: 'member',
      joinedAt: 'TS',
    });
    expect(changes['chatMembers/G1/caio']).toEqual({
      role: 'member',
      joinedAt: 'TS',
    });
  });
});

const myPreview = {
  'conversations/ana/G1/lastMessageId': 'm9',
  'conversations/ana/G1/lastMessage': '',
  'conversations/ana/G1/lastMessageType': 'system',
  'conversations/ana/G1/lastSenderUid': 'ana',
  'conversations/ana/G1/updatedAt': 'TS',
  'conversations/ana/G1/unreadCount': 0,
};
const leftMessage = {
  'chatMembers/G1/ana/leftAt': 'TS',
  'messages/G1/m9': {
    senderUid: 'ana',
    type: 'system',
    event: 'memberLeft',
    targetUid: 'ana',
    createdAt: 'TS',
  },
};

describe('buildLeaveGroupUpdate (W23)', () => {
  it('should write my exit, memberLeft and a preview with +1 for each other active member', () => {
    expect(
      buildLeaveGroupUpdate({
        groupId: 'G1',
        messageId: 'm9',
        myUid: 'ana',
        otherActiveUids: ['bia'],
      }),
    ).toEqual({
      ...leftMessage,
      ...myPreview,
      'conversations/bia/G1/lastMessageId': 'm9',
      'conversations/bia/G1/lastMessage': '',
      'conversations/bia/G1/lastMessageType': 'system',
      'conversations/bia/G1/lastSenderUid': 'ana',
      'conversations/bia/G1/updatedAt': 'TS',
      'conversations/bia/G1/unreadCount': { increment: 1 },
    });
  });

  it('should promote the next admin in the same map, with no adminPromoted message', () => {
    const changes = buildLeaveGroupUpdate({
      groupId: 'G1',
      messageId: 'm9',
      myUid: 'ana',
      otherActiveUids: ['bia', 'caio'],
      nextAdminUid: 'caio',
    });
    expect(changes['chatMembers/G1/caio/role']).toBe('admin');
    expect(
      Object.values(changes).filter(
        value =>
          typeof value === 'object' &&
          value !== null &&
          'event' in value &&
          value.event === 'adminPromoted',
      ),
    ).toHaveLength(0);
  });

  it('should write only my own lines when I am the last member', () => {
    expect(
      buildLeaveGroupUpdate({
        groupId: 'G1',
        messageId: 'm9',
        myUid: 'ana',
        otherActiveUids: [],
      }),
    ).toEqual({ ...leftMessage, ...myPreview });
  });
});

describe('groupNameCopiesUpdate (W2, BR-PRF-006)', () => {
  it('should copy my new name into every active group', () => {
    expect(groupNameCopiesUpdate('ana', ['G1', 'G2'], 'Ana Lima')).toEqual({
      'chatMembers/G1/ana/name': 'Ana Lima',
      'chatMembers/G2/ana/name': 'Ana Lima',
    });
  });

  it('should add nothing without active groups', () => {
    expect(groupNameCopiesUpdate('ana', [], 'Ana Lima')).toEqual({});
  });
});
