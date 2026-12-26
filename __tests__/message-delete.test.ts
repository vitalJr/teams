import {
  buildDeleteForAllUpdate,
  canDeleteForAll,
  DELETE_FOR_ALL_WINDOW_MS,
  deleteForAllRefusal,
  deletedBubbleAccessibilityLabel,
  isWithinDeleteForAllWindow,
  messageIdsToWatch,
} from '../src/lib/message-delete';

const MINUTE = 60 * 1000;
const SERVER_NOW = 10_000_000;
const minutesAgo = (minutes: number) => SERVER_NOW - minutes * MINUTE;

const myText = {
  type: 'text',
  senderUid: 'me',
  createdAt: minutesAgo(1),
};
const OPEN_CHAT = { myUid: 'me', serverNow: SERVER_NOW, isReadOnly: false };

describe('isWithinDeleteForAllWindow (BR-MSG-003)', () => {
  it('should accept 59 minutes', () => {
    expect(isWithinDeleteForAllWindow(minutesAgo(59), SERVER_NOW)).toBe(true);
  });

  it('should refuse exactly 60 minutes', () => {
    expect(
      isWithinDeleteForAllWindow(
        SERVER_NOW - DELETE_FOR_ALL_WINDOW_MS,
        SERVER_NOW,
      ),
    ).toBe(false);
  });
});

describe('canDeleteForAll (§30.1)', () => {
  it('should offer it for my sent text with less than 60 minutes', () => {
    expect(canDeleteForAll(myText, OPEN_CHAT)).toBe(true);
  });

  it('should offer it for my image', () => {
    expect(canDeleteForAll({ ...myText, type: 'image' }, OPEN_CHAT)).toBe(true);
  });

  it('should not offer it after 60 minutes', () => {
    expect(
      canDeleteForAll({ ...myText, createdAt: minutesAgo(61) }, OPEN_CHAT),
    ).toBe(false);
  });

  it("should not offer it for the other person's message", () => {
    expect(canDeleteForAll({ ...myText, senderUid: 'ana' }, OPEN_CHAT)).toBe(
      false,
    );
  });

  it('should never offer it for a system message, even to its author (BR-MSG-007)', () => {
    expect(canDeleteForAll({ ...myText, type: 'system' }, OPEN_CHAT)).toBe(
      false,
    );
  });

  it('should not offer it in a read-only chat (BR-MSG-013)', () => {
    expect(canDeleteForAll(myText, { ...OPEN_CHAT, isReadOnly: true })).toBe(
      false,
    );
  });

  it('should not offer it for a message still sending or failed', () => {
    expect(
      canDeleteForAll({ ...myText, delivery: { state: 'failed' } }, OPEN_CHAT),
    ).toBe(false);
  });

  it('should not offer it for a message already deleted', () => {
    expect(
      canDeleteForAll({ ...myText, deletedAt: minutesAgo(0) }, OPEN_CHAT),
    ).toBe(false);
  });
});

describe('buildDeleteForAllUpdate (W15)', () => {
  const textMessage = {
    id: 'm1',
    senderUid: 'me',
    type: 'text',
    createdAt: 123,
  };

  it('should replace the whole message node keeping only senderUid, type, createdAt and deletedAt', () => {
    expect(
      buildDeleteForAllUpdate({
        chatId: 'ana_me',
        message: textMessage,
        summaryUids: [],
        serverTimestamp: 'TS',
      }),
    ).toEqual({
      'messages/ana_me/m1': {
        senderUid: 'me',
        type: 'text',
        createdAt: 123,
        deletedAt: 'TS',
      },
    });
  });

  it('should delete the attachment together with an image (BR-ATT-004)', () => {
    const changes = buildDeleteForAllUpdate({
      chatId: 'ana_me',
      message: { ...textMessage, type: 'image' },
      summaryUids: [],
      serverTimestamp: 'TS',
    });

    expect(changes['attachments/ana_me/m1']).toBeNull();
  });

  it('should change only lastMessage and lastMessageType of each summary (BR-MSG-014)', () => {
    const changes = buildDeleteForAllUpdate({
      chatId: 'G1',
      message: textMessage,
      summaryUids: ['me', 'ana'],
      serverTimestamp: 'TS',
    });

    expect(changes).toMatchObject({
      'conversations/me/G1/lastMessage': '',
      'conversations/me/G1/lastMessageType': 'deleted',
      'conversations/ana/G1/lastMessage': '',
      'conversations/ana/G1/lastMessageType': 'deleted',
    });
    expect(Object.keys(changes)).toHaveLength(5);
  });
});

describe('deleteForAllRefusal (§30.2, S-MSG-12)', () => {
  it('should be "expired" when the 60 minutes passed on the server clock', () => {
    expect(deleteForAllRefusal(minutesAgo(61), SERVER_NOW)).toBe('expired');
  });

  it('should be "failed" when the deadline did not pass', () => {
    expect(deleteForAllRefusal(minutesAgo(5), SERVER_NOW)).toBe('failed');
  });
});

describe('deletedBubbleAccessibilityLabel (§30.5)', () => {
  it('should read the author, the time and "Mensagem apagada."', () => {
    expect(deletedBubbleAccessibilityLabel('Você', '10:22')).toBe(
      'Você, 10:22: Mensagem apagada.',
    );
  });
});

describe('messageIdsToWatch (A14)', () => {
  const older = [
    { id: 'old', createdAt: minutesAgo(61) },
    { id: 'recentB', createdAt: minutesAgo(5) },
    { id: 'recentA', createdAt: minutesAgo(10) },
    { id: 'deletedOld', createdAt: minutesAgo(70), deletedAt: minutesAgo(1) },
    { id: 'live', createdAt: minutesAgo(1) },
  ];

  it('should watch recent messages outside the live page, sorted', () => {
    expect(messageIdsToWatch(older, new Set(['live']), SERVER_NOW)).toEqual([
      'deletedOld',
      'recentA',
      'recentB',
    ]);
  });

  it('should keep watching a deleted message after 60 minutes, so a late refusal brings the content back (P-MSG-D3)', () => {
    expect(
      messageIdsToWatch(older, new Set(['live']), SERVER_NOW + 60 * MINUTE),
    ).toEqual(['deletedOld']);
  });

  it('should watch nothing when every message is in the live page', () => {
    expect(
      messageIdsToWatch(
        older,
        new Set(older.map(message => message.id)),
        SERVER_NOW,
      ),
    ).toEqual([]);
  });
});
