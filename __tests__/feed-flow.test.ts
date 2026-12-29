// Página das Novidades (STEP-SOC-04, A34) e limpeza tardia das entradas (W49).
import type { Post } from '../src/lib/posts';
import { resolveFeedEntries } from '../src/modules/social/feed-flow';

const mockReadPost = jest.fn();
const mockRemoveFeedEntry = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  readPost: (...args: unknown[]) => mockReadPost(...args),
  removeFeedEntry: (...args: unknown[]) => mockRemoveFeedEntry(...args),
}));
const mockForgetPostImages = jest.fn();
jest.mock('../src/modules/social/post-images', () => ({
  forgetPostImages: (...args: unknown[]) => mockForgetPostImages(...args),
}));

const entry = (id: string, authorUid = 'bob') => ({ id, authorUid, createdAt: 1 });
const postOf = (id: string, authorUid = 'bob'): Post => ({
  id,
  authorUid,
  text: 'Oi',
  createdAt: 1,
  likeCount: 0,
  commentCount: 0,
});

const resolve = (
  entries: ReturnType<typeof entry>[],
  options: { hidden?: string[]; isConnected?: boolean } = {},
) =>
  resolveFeedEntries({
    uid: 'me',
    entries,
    hiddenAuthorIds: new Set(options.hidden ?? []),
    isConnected: options.isConnected ?? true,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockRemoveFeedEntry.mockResolvedValue(undefined);
  mockReadPost.mockImplementation(async (authorUid: string, postId: string) => postOf(postId, authorUid));
});

it('should return the posts of the entries in the same order', async () => {
  const items = await resolve([entry('p2'), entry('p1')]);

  expect(items.map(item => item.post.id)).toEqual(['p2', 'p1']);
  expect(mockRemoveFeedEntry).not.toHaveBeenCalled();
});

it('should drop and remove the entry of a deleted post, forgetting its images', async () => {
  mockReadPost.mockResolvedValueOnce('missing');

  const items = await resolve([entry('p1')]);

  expect(items).toEqual([]);
  expect(mockRemoveFeedEntry).toHaveBeenCalledWith('me', 'p1');
  expect(mockForgetPostImages).toHaveBeenCalledWith('bob', 'p1');
});

it('should drop and remove the entry of a post I can no longer read (ex-contact)', async () => {
  mockReadPost.mockResolvedValueOnce('denied');

  const items = await resolve([entry('p1')]);

  expect(items).toEqual([]);
  expect(mockRemoveFeedEntry).toHaveBeenCalledWith('me', 'p1');
  expect(mockForgetPostImages).not.toHaveBeenCalled();
});

it('should drop the entry of a hidden author without reading the post', async () => {
  const items = await resolve([entry('p1', 'blocked')], { hidden: ['blocked'] });

  expect(items).toEqual([]);
  expect(mockReadPost).not.toHaveBeenCalled();
  expect(mockRemoveFeedEntry).toHaveBeenCalledWith('me', 'p1');
});

it('should only hide stale entries while offline', async () => {
  mockReadPost.mockResolvedValueOnce('missing');

  const items = await resolve([entry('p1')], { isConnected: false });

  expect(items).toEqual([]);
  expect(mockRemoveFeedEntry).not.toHaveBeenCalled();
});

it('should reject the page when a read fails for another reason', async () => {
  mockReadPost.mockRejectedValueOnce(new Error('network'));

  await expect(resolve([entry('p1')])).rejects.toThrow('network');
});
