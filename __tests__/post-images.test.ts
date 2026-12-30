// Imagens das postagens (STEP-SOC-04, BR-SOC-018, A34, A36): a prévia vem da
// memória, do cache do aparelho ou do banco; a foto completa só na memória.
import {
  discardPostImages,
  downloadPostPhoto,
  forgetPostImages,
  getPostPhoto,
  loadPostPreview,
  rememberPostPreviews,
  subscribeForgottenPosts,
} from '../src/modules/social/post-images';

const mockReadPostPreview = jest.fn();
const mockReadPostPhoto = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  readPostPreview: (...args: unknown[]) => mockReadPostPreview(...args),
  readPostPhoto: (...args: unknown[]) => mockReadPostPhoto(...args),
}));
const mockReadCachedPreview = jest.fn();
const mockCachePreview = jest.fn();
const mockForgetCachedPreview = jest.fn();
jest.mock('../src/modules/social/preview-cache', () => ({
  readCachedPreview: (...args: unknown[]) => mockReadCachedPreview(...args),
  cachePreview: (...args: unknown[]) => mockCachePreview(...args),
  forgetCachedPreview: (...args: unknown[]) => mockForgetCachedPreview(...args),
}));
jest.mock('../src/modules/auth/auth.service', () => ({ subscribeAuthState: () => jest.fn() }));

const PREVIEW = 'data:image/jpeg;base64,PREVIEW';
const PHOTO = 'data:image/jpeg;base64,PHOTO';
const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

beforeEach(() => {
  jest.clearAllMocks();
  discardPostImages();
  mockReadCachedPreview.mockResolvedValue(null);
  mockReadPostPreview.mockResolvedValue(PREVIEW);
  mockReadPostPhoto.mockResolvedValue(PHOTO);
});

describe('loadPostPreview', () => {
  it('should read from the database once and keep it on the device', async () => {
    await expect(loadPostPreview('ana', 'p1', true)).resolves.toBe(PREVIEW);
    await loadPostPreview('ana', 'p1', true);

    expect(mockReadPostPreview).toHaveBeenCalledTimes(1);
    expect(mockCachePreview).toHaveBeenCalledWith('ana.p1', PREVIEW);
  });

  it('should use the preview cached on the device without the database, even offline', async () => {
    mockReadCachedPreview.mockResolvedValueOnce(PREVIEW);

    await expect(loadPostPreview('ana', 'p1', false)).resolves.toBe(PREVIEW);
    expect(mockReadPostPreview).not.toHaveBeenCalled();
  });

  it('should fail offline without a cached preview', async () => {
    await expect(loadPostPreview('ana', 'p1', false)).rejects.toThrow();
    expect(mockReadPostPreview).not.toHaveBeenCalled();
  });

  it('should forget the cached preview when the database denies it', async () => {
    mockReadPostPreview.mockRejectedValueOnce(denied());

    await expect(loadPostPreview('ana', 'p1', true)).rejects.toThrow('denied');
    expect(mockForgetCachedPreview).toHaveBeenCalledWith('ana.p1');
  });
});

describe('downloadPostPhoto (A36)', () => {
  it('should keep the full photo only in memory', async () => {
    await downloadPostPhoto('ana', 'p1', true);

    expect(getPostPhoto('ana', 'p1')).toEqual({ status: 'loaded', uri: PHOTO });
    expect(mockCachePreview).not.toHaveBeenCalled();
  });

  it('should fail at once offline', async () => {
    await expect(downloadPostPhoto('ana', 'p1', false)).resolves.toBe(false);

    expect(getPostPhoto('ana', 'p1')).toEqual({ status: 'error' });
    expect(mockReadPostPhoto).not.toHaveBeenCalled();
  });

  it('should forget the photos when the local data is discarded', async () => {
    await downloadPostPhoto('ana', 'p1', true);
    discardPostImages();

    expect(getPostPhoto('ana', 'p1')).toBeUndefined();
  });
});

describe('rememberPostPreviews (album, STEP-SOC-07)', () => {
  it('should keep album previews so the post list does not download them again', async () => {
    rememberPostPreviews([{ authorUid: 'ana', id: 'p1', image: PREVIEW }]);

    await expect(loadPostPreview('ana', 'p1', true)).resolves.toBe(PREVIEW);
    expect(mockCachePreview).toHaveBeenCalledWith('ana.p1', PREVIEW);
    expect(mockReadPostPreview).not.toHaveBeenCalled();
  });

  it('should not write the same preview twice in a session', () => {
    rememberPostPreviews([{ authorUid: 'ana', id: 'p1', image: PREVIEW }]);
    rememberPostPreviews([{ authorUid: 'ana', id: 'p1', image: PREVIEW }]);

    expect(mockCachePreview).toHaveBeenCalledTimes(1);
  });
});

describe('subscribeForgottenPosts', () => {
  it('should tell listeners which post was forgotten until they unsubscribe', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeForgottenPosts(listener);

    forgetPostImages('ana', 'p1');
    unsubscribe();
    forgetPostImages('ana', 'p2');

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('ana', 'p1');
  });
});
