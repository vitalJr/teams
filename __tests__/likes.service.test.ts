// Curtidas no banco (STEP-SOC-05): W40, W41, A38 e as leituras depois de uma negação.
import {
  likePost,
  readLikeState,
  readMyLikes,
  readPostLikes,
  removeMyLikeEntry,
  subscribeMyLikes,
  unlikePost,
} from '../src/modules/social/likes.service';

type Snapshot = { val: () => unknown; exists: () => boolean };

const mockUpdate = jest.fn((_target: string, _changes: unknown): Promise<void> => Promise.resolve());
const mockValues: Record<string, unknown> = {};
const mockListeners: Record<string, (snapshot: Snapshot) => void> = {};
const mockReadPost = jest.fn();

const snapshotOf = (value: unknown): Snapshot => ({
  val: () => value ?? null,
  exists: () => value !== undefined && value !== null,
});

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  increment: (value: number) => ({ increment: value }),
  update: (target: string, changes: unknown) => mockUpdate(target, changes),
  get: async (path: string) => snapshotOf(mockValues[path]),
  onValue: (path: string, onData: (snapshot: Snapshot) => void) => {
    mockListeners[path] = onData;
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/social/posts.service', () => ({
  POST_READ_TIMEOUT_MS: 10000,
  readPost: (...args: unknown[]) => mockReadPost(...args),
}));

beforeEach(() => {
  mockUpdate.mockClear();
  mockReadPost.mockReset();
  Object.keys(mockValues).forEach(path => delete mockValues[path]);
});

describe('likePost (W40)', () => {
  it('should write the like, the counter and the entry in one update', async () => {
    await likePost({ likerUid: 'bob', likerName: 'Bob', postAuthorUid: 'ana', postId: 'p1' });

    expect(mockUpdate).toHaveBeenCalledWith('', {
      'likes/ana/p1/bob': { authorName: 'Bob', createdAt: 'TS' },
      'posts/ana/p1/likeCount': { increment: 1 },
      'socialOut/bob/likes/p1': { postAuthorUid: 'ana' },
    });
  });

  it('should reject with a timeout after 15 s without an answer', async () => {
    jest.useFakeTimers();
    mockUpdate.mockReturnValueOnce(new Promise<void>(() => undefined));
    const writing = likePost({ likerUid: 'bob', likerName: 'Bob', postAuthorUid: 'ana', postId: 'p1' });
    jest.advanceTimersByTime(15000);

    await expect(writing).rejects.toThrow('tempo limite');
    jest.useRealTimers();
  });
});

describe('unlikePost (W41)', () => {
  it('should remove the like and the entry and decrement in one update', async () => {
    await unlikePost({ likerUid: 'bob', postAuthorUid: 'ana', postId: 'p1' });

    expect(mockUpdate).toHaveBeenCalledWith('', {
      'likes/ana/p1/bob': null,
      'posts/ana/p1/likeCount': { increment: -1 },
      'socialOut/bob/likes/p1': null,
    });
  });
});

describe('subscribeMyLikes (A38)', () => {
  it('should deliver the ids of the posts I liked', () => {
    const onData = jest.fn();
    subscribeMyLikes('bob', onData, jest.fn());

    mockListeners['socialOut/bob/likes']?.(
      snapshotOf({ p1: { postAuthorUid: 'ana' }, p2: { wrong: true } }),
    );

    expect(onData).toHaveBeenCalledWith(new Set(['p1']));
  });

  it('should deliver an empty set when I liked nothing', () => {
    const onData = jest.fn();
    subscribeMyLikes('bob', onData, jest.fn());

    mockListeners['socialOut/bob/likes']?.(snapshotOf(null));

    expect(onData).toHaveBeenCalledWith(new Set());
  });
});

describe('readLikeState', () => {
  it('should say the post is gone when it does not exist', async () => {
    mockReadPost.mockResolvedValue('missing');

    await expect(readLikeState('bob', 'ana', 'p1')).resolves.toEqual({
      postExists: false,
      isLiked: false,
    });
  });

  it('should read my like by id', async () => {
    mockReadPost.mockResolvedValue({ id: 'p1' });
    mockValues['likes/ana/p1/bob'] = { authorName: 'Bob', createdAt: 1 };

    await expect(readLikeState('bob', 'ana', 'p1')).resolves.toEqual({
      postExists: true,
      isLiked: true,
    });
  });

  it('should treat a denied post read as existing (only the access changed)', async () => {
    mockReadPost.mockResolvedValue('denied');

    await expect(readLikeState('bob', 'ana', 'p1')).resolves.toEqual({
      postExists: true,
      isLiked: false,
    });
  });
});

describe('removeMyLikeEntry', () => {
  it('should remove only my socialOut entry', async () => {
    await removeMyLikeEntry('bob', 'p1');

    expect(mockUpdate).toHaveBeenCalledWith('', { 'socialOut/bob/likes/p1': null });
  });
});

describe('readPostLikes (A38)', () => {
  it('should read the whole list with the uid of each like', async () => {
    mockValues['likes/ana/p1'] = {
      bob: { authorName: 'Bob', createdAt: 2 },
      broken: { createdAt: 'x' },
    };

    await expect(readPostLikes('ana', 'p1')).resolves.toEqual([
      { uid: 'bob', authorName: 'Bob', createdAt: 2 },
    ]);
  });

  it('should return an empty list when nobody liked', async () => {
    await expect(readPostLikes('ana', 'p1')).resolves.toEqual([]);
  });
});

describe('readMyLikes', () => {
  it('should read my likes with the author of each post', async () => {
    mockValues['socialOut/bob/likes'] = { p1: { postAuthorUid: 'ana' } };

    await expect(readMyLikes('bob')).resolves.toEqual([
      { postId: 'p1', postAuthorUid: 'ana' },
    ]);
  });
});
