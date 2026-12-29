// Comentar e apagar (STEP-SOC-06, FR-SOC-011, FR-SOC-012, W42/W43): as
// conferências antes de gravar e os textos das recusas.
import { TimeoutError } from '../src/lib/timeout';
import {
  deleteCommentWithChecks,
  forgetCommentSendsForTests,
  sendCommentWithChecks,
} from '../src/modules/social/comment-flows';

const mockSendComment = jest.fn();
const mockDeleteComment = jest.fn();
const mockReadComment = jest.fn();
const mockReadMyLastCommentAt = jest.fn();
const mockRemoveMyCommentEntry = jest.fn();
jest.mock('../src/modules/social/comments.service', () => ({
  sendComment: (...args: unknown[]) => mockSendComment(...args),
  deleteComment: (...args: unknown[]) => mockDeleteComment(...args),
  readComment: (...args: unknown[]) => mockReadComment(...args),
  readMyLastCommentAt: (...args: unknown[]) => mockReadMyLastCommentAt(...args),
  removeMyCommentEntry: (...args: unknown[]) => mockRemoveMyCommentEntry(...args),
}));
const mockReadPost = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  readPost: (...args: unknown[]) => mockReadPost(...args),
}));
const mockGetMyProfile = jest.fn();
const mockRetryIfMyNameWasStale = jest.fn();
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: () => mockGetMyProfile(),
  retryIfMyNameWasStale: (...args: unknown[]) => mockRetryIfMyNameWasStale(...args),
}));

const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
const POST = { authorUid: 'ana', id: 'p1' };
let serverTime = 100000;

const send = (overrides: { isConnected?: boolean } = {}) =>
  sendCommentWithChecks({
    isConnected: overrides.isConnected ?? true,
    serverNow: () => serverTime,
    authorUid: 'bruno',
    post: POST,
    text: 'Que foto linda!',
  });

const remove = (myUid: string, authorUid = 'bruno', isConnected = true) =>
  deleteCommentWithChecks({ isConnected, myUid, post: POST, comment: { id: 'c1', authorUid } });

beforeEach(() => {
  jest.clearAllMocks();
  forgetCommentSendsForTests();
  serverTime = 100000;
  mockGetMyProfile.mockResolvedValue({ name: 'Bruno', email: 'b@x.com' });
  mockSendComment.mockResolvedValue(undefined);
  mockDeleteComment.mockResolvedValue(undefined);
  mockRemoveMyCommentEntry.mockResolvedValue(undefined);
  mockReadMyLastCommentAt.mockResolvedValue(null);
  mockReadPost.mockResolvedValue({ id: 'p1' });
  mockRetryIfMyNameWasStale.mockImplementation((error: unknown) => Promise.reject(error));
});

describe('sendCommentWithChecks (W42)', () => {
  it('should send with my name from users/me', async () => {
    await expect(send()).resolves.toEqual({ status: 'done' });
    expect(mockSendComment).toHaveBeenCalledWith({
      authorUid: 'bruno',
      authorName: 'Bruno',
      post: POST,
      text: 'Que foto linda!',
    });
  });

  it('should not write anything without connection', async () => {
    await expect(send({ isConnected: false })).resolves.toEqual({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    expect(mockSendComment).not.toHaveBeenCalled();
  });

  it('should warn about the 5 s interval of this session without writing', async () => {
    await send();
    serverTime += 4000;

    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Aguarde alguns segundos para comentar de novo.',
    });
    expect(mockSendComment).toHaveBeenCalledTimes(1);
  });

  it('should send again 5 s after the previous comment', async () => {
    await send();
    serverTime += 5000;

    await expect(send()).resolves.toEqual({ status: 'done' });
  });

  it('should say "Esta postagem não existe mais." when the post was deleted while writing', async () => {
    mockSendComment.mockRejectedValue(denied());
    mockReadPost.mockResolvedValue('missing');

    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Esta postagem não existe mais.',
    });
    expect(mockRetryIfMyNameWasStale).not.toHaveBeenCalled();
  });

  it('should show the interval message when the rule denies a recent mark (other device)', async () => {
    mockSendComment.mockRejectedValue(denied());
    mockReadMyLastCommentAt.mockResolvedValue(serverTime - 2000);

    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Aguarde alguns segundos para comentar de novo.',
    });
  });

  it('should retry once with my fresh name when the cached one was stale', async () => {
    mockSendComment.mockRejectedValueOnce(denied()).mockResolvedValueOnce(undefined);
    mockRetryIfMyNameWasStale.mockImplementation(
      (_error: unknown, _used: unknown, write: (profile: { name: string }) => Promise<void>) =>
        write({ name: 'Bruno Lima' }),
    );

    await expect(send()).resolves.toEqual({ status: 'done' });
    expect(mockSendComment).toHaveBeenLastCalledWith(
      expect.objectContaining({ authorName: 'Bruno Lima' }),
    );
  });

  it('should show the generic failure when the denial has no known cause', async () => {
    mockSendComment.mockRejectedValue(denied());

    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível comentar.',
    });
  });

  it('should show "Não foi possível comentar. Tente de novo." after 15 s', async () => {
    mockSendComment.mockRejectedValue(new TimeoutError());

    await expect(send()).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível comentar. Tente de novo.',
    });
  });
});

describe('deleteCommentWithChecks (W43)', () => {
  it('should delete and report done', async () => {
    await expect(remove('bruno')).resolves.toEqual({ status: 'done' });
    expect(mockDeleteComment).toHaveBeenCalledWith({
      myUid: 'bruno',
      post: POST,
      comment: { id: 'c1', authorUid: 'bruno' },
    });
  });

  it('should not write anything without connection', async () => {
    await expect(remove('bruno', 'bruno', false)).resolves.toEqual({
      status: 'failed',
      message: 'Sem conexão com a internet.',
    });
    expect(mockDeleteComment).not.toHaveBeenCalled();
  });

  it('should succeed silently when the owner deleted first: the author removes only the entry', async () => {
    mockDeleteComment.mockRejectedValue(denied());

    await expect(remove('bruno')).resolves.toEqual({ status: 'done' });
    expect(mockRemoveMyCommentEntry).toHaveBeenCalledWith('bruno', 'c1');
  });

  it('should succeed silently when the author deleted first and the owner finds nothing', async () => {
    mockDeleteComment.mockRejectedValue(denied());
    mockReadComment.mockResolvedValue(null);

    await expect(remove('ana')).resolves.toEqual({ status: 'done' });
    expect(mockRemoveMyCommentEntry).not.toHaveBeenCalled();
  });

  it('should fail when the comment is still there after a denial', async () => {
    mockDeleteComment.mockRejectedValue(denied());
    mockReadComment.mockResolvedValue({ id: 'c1' });

    await expect(remove('ana')).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível apagar o comentário. Tente de novo.',
    });
  });

  it('should fail on a timeout without reading', async () => {
    mockDeleteComment.mockRejectedValue(new TimeoutError());

    await expect(remove('bruno')).resolves.toEqual({
      status: 'failed',
      message: 'Não foi possível apagar o comentário. Tente de novo.',
    });
    expect(mockRemoveMyCommentEntry).not.toHaveBeenCalled();
  });
});
