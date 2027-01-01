import {
  buildMarkAsReadUpdate,
  combineReaders,
  groupReaders,
  isReadByAll,
  newestIncomingId,
  READ_WRITE_INTERVAL_MS,
  readWriteDelay,
  type ReaderResult,
} from '../src/lib/read-receipts';

const ready = (lastReadAt?: number): ReaderResult => ({
  status: 'ready',
  lastReadAt,
});

describe('isReadByAll in 1:1 (BR-PRS-004)', () => {
  it('should be read when the other read at or after createdAt', () => {
    expect(isReadByAll(10, [{ uid: 'bia', lastReadAt: 10 }])).toBe(true);
  });

  it('should not be read when the other read before createdAt', () => {
    expect(isReadByAll(10, [{ uid: 'bia', lastReadAt: 9 }])).toBe(false);
  });

  it('should not be read when the other never read the chat', () => {
    expect(isReadByAll(10, [{ uid: 'bia' }])).toBe(false);
  });

  it('should not be read while the reads are unavailable (loading, denied, read-only)', () => {
    expect(isReadByAll(10, null)).toBe(false);
  });
});

describe('isReadByAll in a group (BR-PRS-008, S-PRS-2, S-PRS-5)', () => {
  it('should be read only when every member who counts read it', () => {
    const readers = [
      { uid: 'bia', joinedAt: 1, lastReadAt: 20 },
      { uid: 'caio', joinedAt: 1, lastReadAt: 5 },
    ];

    expect(isReadByAll(10, readers)).toBe(false);
    expect(isReadByAll(4, readers)).toBe(true);
  });

  it('should not count who joined after the message', () => {
    const readers = [
      { uid: 'bia', joinedAt: 1, lastReadAt: 20 },
      { uid: 'pedro', joinedAt: 15 },
    ];

    expect(isReadByAll(10, readers)).toBe(true);
  });

  it('should stay sent when nobody counts', () => {
    expect(
      isReadByAll(10, [{ uid: 'pedro', joinedAt: 15, lastReadAt: 30 }]),
    ).toBe(false);
  });
});

describe('combineReaders', () => {
  const members = [
    { uid: 'bia', joinedAt: 1 },
    { uid: 'caio', joinedAt: 2 },
  ];

  it('should give each member their lastReadAt when every read arrived', () => {
    expect(
      combineReaders(
        members,
        new Map([
          ['bia', ready(5)],
          ['caio', ready()],
        ]),
      ),
    ).toEqual([
      { uid: 'bia', joinedAt: 1, lastReadAt: 5 },
      { uid: 'caio', joinedAt: 2, lastReadAt: undefined },
    ]);
  });

  it('should give nothing while a read is still loading', () => {
    expect(combineReaders(members, new Map([['bia', ready(5)]]))).toBeNull();
  });

  it('should give nothing when any member is denied (someone turned it off, BR-PRS-006)', () => {
    expect(
      combineReaders(
        members,
        new Map<string, ReaderResult>([
          ['bia', ready(5)],
          ['caio', { status: 'denied' }],
        ]),
      ),
    ).toBeNull();
  });
});

describe('groupReaders', () => {
  it('should keep the other active members with their entry', () => {
    expect(
      groupReaders(
        [
          { id: 'me', joinedAt: 1 },
          { id: 'bia', joinedAt: 2 },
          { id: 'ana', joinedAt: 1, leftAt: 3 },
        ],
        'me',
      ),
    ).toEqual([{ uid: 'bia', joinedAt: 2 }]);
  });

  it('should be undefined while the members load', () => {
    expect(groupReaders(undefined, 'me')).toBeUndefined();
  });
});

describe('readWriteDelay (S-PRS-8)', () => {
  it('should write at once the first time', () => {
    expect(readWriteDelay(undefined, 1000)).toBe(0);
  });

  it('should wait the rest of the second after a recent write', () => {
    expect(readWriteDelay(1000, 1300)).toBe(READ_WRITE_INTERVAL_MS - 300);
  });

  it('should write at once after a second', () => {
    expect(readWriteDelay(1000, 2500)).toBe(0);
  });
});

describe('buildMarkAsReadUpdate (W17)', () => {
  it('should reset the counter and write my lastReadAt where I can send', () => {
    expect(
      buildMarkAsReadUpdate({
        uid: 'me',
        chatId: 'G1',
        withReadReceipt: true,
        serverTimestamp: 'TS',
      }),
    ).toEqual({
      'conversations/me/G1/unreadCount': 0,
      'conversations/me/G1/lastMentionAt': null,
      'conversations/me/G1/lastMentionBy': null,
      'chatReads/G1/me': { lastReadAt: 'TS' },
    });
  });

  it('should only reset the counter in a read-only chat (BR-PRS-011)', () => {
    expect(
      buildMarkAsReadUpdate({
        uid: 'me',
        chatId: 'G1',
        withReadReceipt: false,
        serverTimestamp: 'TS',
      }),
    ).toEqual({
      'conversations/me/G1/unreadCount': 0,
      // Abrir o grupo tira a marca "@" também somente leitura (BR-MEN-007).
      'conversations/me/G1/lastMentionAt': null,
      'conversations/me/G1/lastMentionBy': null,
    });
  });

  it('should not touch the mention mark in a 1:1', () => {
    expect(
      buildMarkAsReadUpdate({
        uid: 'me',
        chatId: 'ana_me',
        withReadReceipt: true,
        serverTimestamp: 'TS',
      }),
    ).toEqual({
      'conversations/me/ana_me/unreadCount': 0,
      'chatReads/ana_me/me': { lastReadAt: 'TS' },
    });
  });
});

describe('newestIncomingId', () => {
  it('should find the newest message from someone else', () => {
    expect(
      newestIncomingId(
        [
          { id: 'm1', senderUid: 'bia' },
          { id: 'm2', senderUid: 'bia' },
          { id: 'm3', senderUid: 'me' },
        ],
        'me',
      ),
    ).toBe('m2');
  });

  it('should be undefined when every message is mine', () => {
    expect(
      newestIncomingId([{ id: 'm1', senderUid: 'me' }], 'me'),
    ).toBeUndefined();
  });
});
