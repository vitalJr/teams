// Comentários no banco (STEP-SOC-06): W42, W43, A39 e leituras por id.
import {
  deleteComment,
  readComment,
  readMyComments,
  readMyLastCommentAt,
  removeMyCommentEntry,
  sendComment,
  subscribeCommentArrivals,
  subscribeCommentPage,
} from '../src/modules/social/comments.service';

type Child = { key: string; val: () => unknown; ref: { toString: () => string } };
type Snapshot = { val: () => unknown; exists: () => boolean; forEach: (visit: (child: Child) => boolean | void) => void };

const mockUpdate = jest.fn((_target: string, _changes: unknown): Promise<void> => Promise.resolve());
const mockValues: Record<string, unknown> = {};
const mockQueries: unknown[][] = [];
let mockListener: ((snapshot: Snapshot) => void) | null = null;

const snapshotOf = (value: unknown): Snapshot => ({
  val: () => value ?? null,
  exists: () => value !== undefined && value !== null,
  forEach: visit => {
    Object.entries((value ?? {}) as Record<string, unknown>).forEach(([key, item]) =>
      visit({ key, val: () => item, ref: { toString: () => key } }),
    );
  },
});

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  push: (path: string) => ({ key: path === '' ? null : 'c9' }),
  serverTimestamp: () => 'TS',
  increment: (value: number) => ({ increment: value }),
  update: (target: string, changes: unknown) => mockUpdate(target, changes),
  get: async (path: string) => snapshotOf(mockValues[path]),
  query: (...parts: unknown[]) => {
    mockQueries.push(parts);
    return parts[0];
  },
  orderByChild: (child: string) => ({ orderByChild: child }),
  limitToFirst: (limit: number) => ({ limitToFirst: limit }),
  startAt: (...values: unknown[]) => ({ startAt: values }),
  onValue: (_query: unknown, onData: (snapshot: Snapshot) => void) => {
    mockListener = onData;
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/social/posts.service', () => ({ POST_READ_TIMEOUT_MS: 10000 }));

const POST = { authorUid: 'ana', id: 'p1' };
const stored = (createdAt: number) => ({ authorUid: 'bob', authorName: 'Bob', text: 'Oi', createdAt });

beforeEach(() => {
  mockUpdate.mockClear();
  mockQueries.length = 0;
  mockListener = null;
  Object.keys(mockValues).forEach(path => delete mockValues[path]);
});

describe('subscribeCommentPage (A39)', () => {
  it('should ask the first 31 by createdAt (V11: limitToFirst)', () => {
    subscribeCommentPage(POST, null, jest.fn(), jest.fn());

    expect(mockQueries[0]).toEqual([
      'comments/ana/p1',
      { orderByChild: 'createdAt' },
      { limitToFirst: 31 },
    ]);
  });

  it('should start at the cursor (32 with it) and drop the repeated cursor', () => {
    const onData = jest.fn();
    subscribeCommentPage(POST, { id: 'c1', createdAt: 1 }, onData, jest.fn());
    mockListener?.(snapshotOf({ c1: stored(1), c2: stored(2) }));

    expect(mockQueries[0]).toEqual([
      'comments/ana/p1',
      { orderByChild: 'createdAt' },
      { startAt: [1, 'c1'] },
      { limitToFirst: 32 },
    ]);
    expect(onData).toHaveBeenCalledWith([{ id: 'c2', ...stored(2) }]);
  });

  it('should listen to the arrivals after the opening time, up to 50', () => {
    subscribeCommentArrivals(POST, 100, jest.fn(), jest.fn());

    expect(mockQueries[0]).toEqual([
      'comments/ana/p1',
      { orderByChild: 'createdAt' },
      { startAt: [101] },
      { limitToFirst: 50 },
    ]);
  });
});

describe('writes', () => {
  it('should write W42 in one update with the pushed id', async () => {
    await sendComment({ authorUid: 'bob', authorName: 'Bob', post: POST, text: 'Oi' });

    expect(mockUpdate).toHaveBeenCalledWith('', expect.objectContaining({
      'comments/ana/p1/c9': { authorUid: 'bob', authorName: 'Bob', text: 'Oi', createdAt: 'TS' },
      'posts/ana/p1/commentCount': { increment: 1 },
      'posts/ana/p1/lastCommentId': 'c9',
    }));
  });

  it('should write W43 with −1', async () => {
    await deleteComment({ myUid: 'ana', post: POST, comment: { id: 'c1', authorUid: 'bob' } });

    expect(mockUpdate).toHaveBeenCalledWith('', {
      'comments/ana/p1/c1': null,
      'posts/ana/p1/commentCount': { increment: -1 },
      'posts/ana/p1/lastRemovedCommentId': 'c1',
    });
  });

  it('should remove only my loose entry', async () => {
    await removeMyCommentEntry('bob', 'c1');

    expect(mockUpdate).toHaveBeenCalledWith('', { 'socialOut/bob/comments/c1': null });
  });
});

describe('reads', () => {
  it('should read a comment by id, or null when it is gone', async () => {
    mockValues['comments/ana/p1/c1'] = stored(1);

    await expect(readComment(POST, 'c1')).resolves.toEqual({ id: 'c1', ...stored(1) });
    await expect(readComment(POST, 'c2')).resolves.toBeNull();
  });

  it('should read my last comment time and my comments index', async () => {
    mockValues['socialRate/bob/comment/at'] = 1234;
    mockValues['socialOut/bob/comments'] = {
      c1: { postAuthorUid: 'ana', postId: 'p1' },
      bad: { postAuthorUid: 'ana' },
    };

    await expect(readMyLastCommentAt('bob')).resolves.toBe(1234);
    await expect(readMyComments('bob')).resolves.toEqual([
      { commentId: 'c1', postAuthorUid: 'ana', postId: 'p1' },
    ]);
  });
});
