import {
  groupMessages,
  lastIncomingMessageId,
} from '../src/lib/message-groups';

const MINUTE = 60 * 1000;
const DAY_1 = new Date(2026, 11, 9, 10, 0).getTime();
const DAY_2 = new Date(2026, 11, 10, 10, 0).getTime();

const message = (id: string, senderUid: string, createdAt: number) => ({
  id,
  senderUid,
  text: id,
  createdAt,
});

const summary = (rows: ReturnType<typeof groupMessages>) =>
  rows.map(row => (row.type === 'date' ? 'date' : `${row.id}:${row.position}`));

describe('groupMessages', () => {
  it('should return no rows for no messages', () => {
    expect(groupMessages([])).toEqual([]);
  });

  it('should start with a date separator', () => {
    const rows = groupMessages([message('a', 'ana', DAY_1)]);

    expect(rows[0]).toEqual({ type: 'date', id: 'date-a', timestamp: DAY_1 });
    expect(summary(rows)).toEqual(['date', 'a:single']);
  });

  it('should group consecutive messages from the same author', () => {
    const rows = groupMessages([
      message('a', 'ana', DAY_1),
      message('b', 'ana', DAY_1 + MINUTE),
      message('c', 'ana', DAY_1 + 2 * MINUTE),
    ]);

    expect(summary(rows)).toEqual(['date', 'a:first', 'b:middle', 'c:last']);
  });

  it('should split groups when the author changes', () => {
    const rows = groupMessages([
      message('a', 'ana', DAY_1),
      message('b', 'bia', DAY_1 + MINUTE),
      message('c', 'bia', DAY_1 + 2 * MINUTE),
    ]);

    expect(summary(rows)).toEqual(['date', 'a:single', 'b:first', 'c:last']);
  });

  it('should split groups after 5 minutes without messages', () => {
    const rows = groupMessages([
      message('a', 'ana', DAY_1),
      message('b', 'ana', DAY_1 + 5 * MINUTE),
    ]);

    expect(summary(rows)).toEqual(['date', 'a:single', 'b:single']);
  });

  it('should add a separator and a new group when the day changes', () => {
    const rows = groupMessages([
      message('a', 'ana', DAY_1),
      message('b', 'ana', DAY_2),
    ]);

    expect(summary(rows)).toEqual(['date', 'a:single', 'date', 'b:single']);
  });
});

describe('lastIncomingMessageId', () => {
  const incoming = (id: string, senderUid: string) => ({
    id,
    senderUid,
    createdAt: 1,
  });

  it('should return the most recent message from the other person', () => {
    const messages = [
      incoming('m1', 'bia'),
      incoming('m2', 'bia'),
      incoming('m3', 'ana'),
    ];

    expect(lastIncomingMessageId(messages, 'ana')).toBe('m2');
  });

  it('should return undefined when all messages are mine', () => {
    expect(
      lastIncomingMessageId([incoming('m1', 'ana')], 'ana'),
    ).toBeUndefined();
  });

  it('should return undefined for an empty chat', () => {
    expect(lastIncomingMessageId([], 'ana')).toBeUndefined();
  });
});
