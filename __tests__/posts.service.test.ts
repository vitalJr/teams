// Postagens no banco (STEP-SOC-04): W38, W39, A34 (Novidades), A35, A37, W49;
// álbum A41 (STEP-SOC-07).
import {
  deletePost,
  publishPost,
  readFanOutReaders,
  readFeedPage,
  readOlderPhotos,
  readPost,
  removeFeedEntry,
  subscribeFeedArrivals,
  subscribeLatestPhotos,
  subscribePhotoCount,
} from '../src/modules/social/posts.service';

type Constraint = { kind: string; value: unknown; key?: string };
type Target = { path: string; constraints: Constraint[] };
type Snapshot = { forEach: (visit: (child: any) => void) => void; val: () => unknown };

const mockUpdate = jest.fn((_target: Target, _changes: unknown): Promise<void> => Promise.resolve());
const mockGet = jest.fn((_target: Target): Promise<Snapshot> => Promise.resolve(snapshotOf(null)));
const mockListeners: { target: Target; onData: (snapshot: Snapshot) => void }[] = [];
const mockKnownDeleted = new Set<string>();

function snapshotOf(value: unknown): Snapshot {
  return {
    val: () => value,
    forEach: visit => {
      if (value !== null && typeof value === 'object') {
        Object.entries(value).forEach(([childKey, childValue]) =>
          visit({ key: childKey, val: () => childValue, ref: { toString: () => childKey } }),
        );
      }
    },
  };
}

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => ({ path, constraints: [] }),
  query: (target: Target, ...constraints: Constraint[]) => ({ path: target.path, constraints }),
  orderByChild: (value: string) => ({ kind: 'orderByChild', value }),
  startAt: (value: number) => ({ kind: 'startAt', value }),
  endAt: (value: number, key?: string) => ({ kind: 'endAt', value, key }),
  limitToLast: (value: number) => ({ kind: 'limitToLast', value }),
  serverTimestamp: () => 'TS',
  increment: (value: number) => ({ increment: value }),
  push: () => ({ key: 'newPost' }),
  update: (target: Target, changes: unknown) => mockUpdate(target, changes),
  get: (target: Target) => mockGet(target),
  onValue: (target: Target, onData: (snapshot: Snapshot) => void) => {
    mockListeners.push({ target, onData });
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/users/deleted-users.service', () => ({
  isKnownDeleted: (uid: string) => mockKnownDeleted.has(uid),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockUpdate.mockClear();
  mockGet.mockClear();
  mockListeners.length = 0;
  mockKnownDeleted.clear();
});

describe('publishPost (W38)', () => {
  it('should write the post and the fan-out in one update and return the new id', async () => {
    await expect(
      publishPost({ authorUid: 'ana', text: 'Oi', readerUids: ['bob'] }),
    ).resolves.toBe('newPost');

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    const changes = mockUpdate.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(changes['posts/ana/newPost']).toEqual({
      text: 'Oi',
      createdAt: 'TS',
      likeCount: 0,
      commentCount: 0,
    });
    expect(changes['feed/bob/newPost']).toEqual({ authorUid: 'ana', createdAt: 'TS' });
  });

  it('should add one to the photo counter for a photo post', async () => {
    await publishPost({
      authorUid: 'ana',
      text: '',
      photo: { width: 1, height: 1, fullImage: 'F', preview: 'P' },
      readerUids: [],
    });

    const changes = mockUpdate.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(changes['photoCounts/ana/count']).toEqual({ increment: 1 });
  });
});

describe('deletePost (W39)', () => {
  it('should subtract one from the photo counter for a photo post', async () => {
    await deletePost({ authorUid: 'ana', post: { id: 'p1', photo: { width: 1, height: 1 } }, readerUids: ['bob'] });

    const changes = mockUpdate.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(changes['photoCounts/ana/count']).toEqual({ increment: -1 });
    expect(changes['feed/bob/p1']).toBeNull();
  });
});

describe('readFanOutReaders', () => {
  it('should return my contacts without the known deleted accounts', async () => {
    mockGet.mockResolvedValueOnce(snapshotOf({ bob: {}, gone: {} }));
    mockKnownDeleted.add('gone');

    await expect(readFanOutReaders('ana')).resolves.toEqual(['bob']);
  });

  it('should return no readers without contacts', async () => {
    await expect(readFanOutReaders('ana')).resolves.toEqual([]);
  });
});

describe('readFeedPage (A34)', () => {
  it('should read the 20 most recent entries of my feed', async () => {
    await readFeedPage('me');

    expect(mockGet.mock.calls[0]?.[0]).toEqual({
      path: 'feed/me',
      constraints: [
        { kind: 'orderByChild', value: 'createdAt' },
        { kind: 'limitToLast', value: 20 },
      ],
    });
  });

  it('should read the page before the cursor without repeating it', async () => {
    mockGet.mockResolvedValueOnce(
      snapshotOf({
        p1: { authorUid: 'bob', createdAt: 1 },
        p2: { authorUid: 'bob', createdAt: 2 },
      }),
    );

    const entries = await readFeedPage('me', { id: 'p2', authorUid: 'bob', createdAt: 2 });

    expect(mockGet.mock.calls[0]?.[0].constraints).toContainEqual({ kind: 'endAt', value: 2, key: 'p2' });
    expect(entries.map(entry => entry.id)).toEqual(['p1']);
  });
});

describe('subscribeFeedArrivals', () => {
  it('should listen only to entries after the newest loaded one', () => {
    subscribeFeedArrivals('me', 500, jest.fn(), jest.fn());

    expect(mockListeners[0]?.target.constraints).toContainEqual({ kind: 'startAt', value: 501 });
  });
});

describe('readPost', () => {
  it('should return the post with its id and author', async () => {
    mockGet.mockResolvedValueOnce(snapshotOf({ text: 'Oi', createdAt: 1, likeCount: 0, commentCount: 0 }));

    await expect(readPost('bob', 'p1')).resolves.toEqual({
      id: 'p1',
      authorUid: 'bob',
      text: 'Oi',
      createdAt: 1,
      likeCount: 0,
      commentCount: 0,
    });
  });

  it('should return "missing" for a deleted post', async () => {
    await expect(readPost('bob', 'p1')).resolves.toBe('missing');
  });

  it('should return "denied" when the rule denies the read', async () => {
    mockGet.mockRejectedValueOnce(denied());

    await expect(readPost('bob', 'p1')).resolves.toBe('denied');
  });
});

describe('removeFeedEntry (W49)', () => {
  it('should remove only my own entry', async () => {
    await removeFeedEntry('me', 'p1');

    expect(mockUpdate.mock.calls[0]?.[1]).toEqual({ 'feed/me/p1': null });
  });
});

describe('subscribePhotoCount (A37)', () => {
  it('should deliver 0 when there is no counter', () => {
    const onData = jest.fn();
    subscribePhotoCount('me', onData, jest.fn());
    mockListeners[0]?.onData(snapshotOf(null));

    expect(onData).toHaveBeenCalledWith(0);
  });

  it('should deliver the stored count', () => {
    const onData = jest.fn();
    subscribePhotoCount('me', onData, jest.fn());
    mockListeners[0]?.onData(snapshotOf({ count: 7, lastPostId: 'p', updatedAt: 1 }));

    expect(onData).toHaveBeenCalledWith(7);
  });
});

describe('subscribeLatestPhotos (A41)', () => {
  const PREVIEW = 'data:image/jpeg;base64,AAAA';

  it('should listen to the 12 newest previews ordered by createdAt (rule: at most 24)', () => {
    subscribeLatestPhotos('ana', jest.fn(), jest.fn());

    expect(mockListeners[0]?.target).toEqual({
      path: 'postPreviews/ana',
      constraints: [
        { kind: 'orderByChild', value: 'createdAt' },
        { kind: 'limitToLast', value: 12 },
      ],
    });
  });

  it('should deliver the photos with the post id and the owner, skipping invalid ones', () => {
    const onData = jest.fn();
    subscribeLatestPhotos('ana', onData, jest.fn());
    mockListeners[0]?.onData(
      snapshotOf({
        p1: { image: PREVIEW, createdAt: 10 },
        p2: { image: 'not-a-jpeg', createdAt: 20 },
      }),
    );

    expect(onData).toHaveBeenCalledWith([
      { id: 'p1', authorUid: 'ana', createdAt: 10, image: PREVIEW },
    ]);
  });
});

describe('readOlderPhotos (A41)', () => {
  const PREVIEW = 'data:image/jpeg;base64,AAAA';

  it('should read the 12 photos before the cursor without repeating it', async () => {
    mockGet.mockResolvedValueOnce(
      snapshotOf({
        p1: { image: PREVIEW, createdAt: 1 },
        p2: { image: PREVIEW, createdAt: 2 },
      }),
    );

    const photos = await readOlderPhotos('ana', {
      id: 'p2',
      authorUid: 'ana',
      createdAt: 2,
      image: PREVIEW,
    });

    expect(mockGet.mock.calls[0]?.[0]).toEqual({
      path: 'postPreviews/ana',
      constraints: [
        { kind: 'orderByChild', value: 'createdAt' },
        { kind: 'endAt', value: 2, key: 'p2' },
        { kind: 'limitToLast', value: 13 },
      ],
    });
    expect(photos.map(photo => photo.id)).toEqual(['p1']);
  });
});
