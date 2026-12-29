// Publicar postagem (STEP-SOC-04, FR-SOC-007, BR-SOC-005/006, W38): conferências
// antes de gravar e os textos das recusas.
import { AppError } from '../src/lib/errors';
import {
  PHOTO_LIMIT_MESSAGE,
  POST_COOLDOWN_MESSAGE,
  POST_PUBLISH_FAILED_MESSAGE,
} from '../src/lib/posts';
import { TimeoutError } from '../src/lib/timeout';
import {
  forgetPostPublishesForTests,
  publishPostWithChecks,
} from '../src/modules/social/post-publish-flow';

const mockPublishPost = jest.fn();
const mockReadFanOutReaders = jest.fn();
const mockReadMyLastPostAt = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  publishPost: (...args: unknown[]) => mockPublishPost(...args),
  readFanOutReaders: (...args: unknown[]) => mockReadFanOutReaders(...args),
  readMyLastPostAt: (...args: unknown[]) => mockReadMyLastPostAt(...args),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
const PICKED = { uri: 'file:///photo.jpg', width: 2000, height: 1500 };
const PREPARED = {
  width: 1024,
  height: 768,
  fullImage: 'data:image/jpeg;base64,FULL',
  preview: 'data:image/jpeg;base64,PREVIEW',
};
const mockPreparePhoto = jest.fn();

let serverTime = 100000;
const publish = (
  overrides: Partial<{ isConnected: boolean; text: string; photo: typeof PICKED | null; photoCount: number }> = {},
) =>
  publishPostWithChecks({
    isConnected: overrides.isConnected ?? true,
    serverNow: () => serverTime,
    authorUid: 'ana',
    text: overrides.text ?? 'Olá',
    photo: overrides.photo ?? null,
    photoCount: overrides.photoCount ?? 0,
    preparePhoto: mockPreparePhoto,
  });

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  forgetPostPublishesForTests();
  serverTime = 100000;
  mockPublishPost.mockResolvedValue('p1');
  mockReadFanOutReaders.mockResolvedValue(['bob']);
  mockReadMyLastPostAt.mockResolvedValue(null);
  mockPreparePhoto.mockResolvedValue(PREPARED);
});

it('should publish a text post to my current contacts', async () => {
  await expect(publish()).resolves.toEqual({ status: 'published', postId: 'p1' });
  expect(mockPublishPost).toHaveBeenCalledWith({
    authorUid: 'ana',
    text: 'Olá',
    photo: undefined,
    readerUids: ['bob'],
  });
});

it('should compress the photo before publishing it', async () => {
  await publish({ photo: PICKED });

  expect(mockPreparePhoto).toHaveBeenCalledWith(PICKED);
  expect(mockPublishPost).toHaveBeenCalledWith(expect.objectContaining({ photo: PREPARED }));
});

it('should not write anything offline', async () => {
  await expect(publish({ isConnected: false })).resolves.toEqual({
    status: 'failed',
    message: 'Sem conexão com a internet.',
  });
  expect(mockPublishPost).not.toHaveBeenCalled();
});

it('should refuse a second post within 30 s of this session without writing (BR-SOC-006)', async () => {
  await publish();
  serverTime += 29000;

  await expect(publish()).resolves.toEqual({ status: 'failed', message: POST_COOLDOWN_MESSAGE });
  expect(mockPublishPost).toHaveBeenCalledTimes(1);
});

it('should allow a new post after 30 s', async () => {
  await publish();
  serverTime += 30000;

  await expect(publish()).resolves.toEqual({ status: 'published', postId: 'p1' });
});

it('should refuse a photo at the 50-photo limit without preparing it (BR-SOC-005)', async () => {
  await expect(publish({ photo: PICKED, photoCount: 50 })).resolves.toEqual({
    status: 'failed',
    message: PHOTO_LIMIT_MESSAGE,
  });
  expect(mockPreparePhoto).not.toHaveBeenCalled();
});

it('should still publish only text at the 50-photo limit', async () => {
  await expect(publish({ photoCount: 50 })).resolves.toEqual({ status: 'published', postId: 'p1' });
});

it('should show the image message when the photo cannot be compressed', async () => {
  mockPreparePhoto.mockRejectedValue(
    new AppError('image-unusable', 'Não foi possível enviar esta imagem. Escolha outra.'),
  );

  await expect(publish({ photo: PICKED })).resolves.toEqual({
    status: 'failed',
    message: 'Não foi possível enviar esta imagem. Escolha outra.',
  });
  expect(mockPublishPost).not.toHaveBeenCalled();
});

it('should tell the interval when the rule denies within 30 s of the last post (another device)', async () => {
  mockPublishPost.mockRejectedValue(denied());
  mockReadMyLastPostAt.mockResolvedValue(serverTime - 10000);

  await expect(publish()).resolves.toEqual({ status: 'failed', message: POST_COOLDOWN_MESSAGE });
  expect(mockPublishPost).toHaveBeenCalledTimes(1);
});

it('should re-read the contacts and retry once when the rule denies outside the interval', async () => {
  mockPublishPost.mockRejectedValueOnce(denied()).mockResolvedValueOnce('p2');
  mockReadFanOutReaders.mockResolvedValueOnce(['bob', 'gone']).mockResolvedValueOnce(['bob']);

  await expect(publish()).resolves.toEqual({ status: 'published', postId: 'p2' });
  expect(mockPublishPost).toHaveBeenLastCalledWith(expect.objectContaining({ readerUids: ['bob'] }));
});

it('should fail with the generic message when the retry is also denied', async () => {
  mockPublishPost.mockRejectedValue(denied());

  await expect(publish()).resolves.toEqual({ status: 'failed', message: POST_PUBLISH_FAILED_MESSAGE });
  expect(mockPublishPost).toHaveBeenCalledTimes(2);
});

it('should fail with the generic message after the 15 s timeout', async () => {
  mockPublishPost.mockRejectedValue(new TimeoutError());

  await expect(publish()).resolves.toEqual({ status: 'failed', message: POST_PUBLISH_FAILED_MESSAGE });
});

it('should not start the interval after a failed post', async () => {
  mockPublishPost.mockRejectedValueOnce(new Error('network'));
  await publish();

  await expect(publish()).resolves.toEqual({ status: 'published', postId: 'p1' });
});
