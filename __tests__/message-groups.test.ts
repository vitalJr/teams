import { groupMessages, sequenceEdges } from '../src/lib/message-groups';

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

describe('groupMessages with group system messages (D44)', () => {
  const system = (id: string, createdAt: number) => ({
    ...message(id, 'bia', createdAt),
    type: 'system',
  });

  it('should keep a system message out of any sequence and restart the sequence after it', () => {
    const rows = groupMessages([
      { ...message('a', 'bia', DAY_1), type: 'text' },
      system('s', DAY_1 + MINUTE),
      { ...message('b', 'bia', DAY_1 + 2 * MINUTE), type: 'text' },
    ]);

    expect(summary(rows)).toEqual(['date', 'a:single', 's:single', 'b:single']);
  });
});

describe('sequenceEdges', () => {
  it('should mark a single bubble as both start and end', () => {
    expect(sequenceEdges('single')).toEqual({
      startsSequence: true,
      endsSequence: true,
    });
  });

  it('should show the name only on the first bubble', () => {
    expect(sequenceEdges('first')).toEqual({
      startsSequence: true,
      endsSequence: false,
    });
  });

  it('should show the avatar only on the last bubble', () => {
    expect(sequenceEdges('last')).toEqual({
      startsSequence: false,
      endsSequence: true,
    });
  });

  it('should show neither on a middle bubble', () => {
    expect(sequenceEdges('middle')).toEqual({
      startsSequence: false,
      endsSequence: false,
    });
  });
});
