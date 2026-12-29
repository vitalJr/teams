// Hooks das curtidas (STEP-SOC-05, FR-SOC-010): toque otimista com toques
// rápidos, sem conexão, falha, postagem apagada e a lista de quem curtiu.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useLikesList, type LikesListView } from '../src/hooks/useLikesList';
import { usePostLikes, type PostLikeState } from '../src/hooks/usePostLikes';
import type { Post } from '../src/lib/posts';

let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockNavigate = jest.fn();
let mockHidden: ReadonlySet<string> = new Set();
let mockOnMyLikes: (likedPostIds: ReadonlySet<string>) => void = () => undefined;
const mockLikePost = jest.fn();
const mockUnlikePost = jest.fn();
const mockReadLikeState = jest.fn();
const mockRemoveMyLikeEntry = jest.fn();
const mockReadPostLikes = jest.fn();

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsConnected: () => mockIsConnected }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({ status: 'ready', data: { name: 'Eu' }, retry: jest.fn() }),
}));
jest.mock('../src/hooks/useHiddenAuthorIds', () => ({ useHiddenAuthorIds: () => mockHidden }));
jest.mock('../src/modules/social/likes.service', () => ({
  subscribeMyLikes: (_uid: string, onData: (likedPostIds: ReadonlySet<string>) => void) => {
    mockOnMyLikes = onData;
    return () => undefined;
  },
  likePost: (...args: unknown[]) => mockLikePost(...args),
  unlikePost: (...args: unknown[]) => mockUnlikePost(...args),
  readLikeState: (...args: unknown[]) => mockReadLikeState(...args),
  removeMyLikeEntry: (...args: unknown[]) => mockRemoveMyLikeEntry(...args),
  readPostLikes: (...args: unknown[]) => mockReadPostLikes(...args),
}));

const post = (extra: Partial<Post> = {}): Post => ({
  id: 'p1',
  authorUid: 'ana',
  text: 'Oi',
  createdAt: 1,
  likeCount: 4,
  commentCount: 0,
  ...extra,
});
const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

let root: Root;
let likeFor: (post: Post) => PostLikeState;
const mockOnGone = jest.fn();

function LikesProbe() {
  likeFor = usePostLikes(mockOnGone);
  return null;
}

async function renderLikes(likedPostIds: string[] = []) {
  await act(async () => root.render(<LikesProbe />));
  await act(async () => mockOnMyLikes(new Set(likedPostIds)));
}

/** Uma gravação que termina quando o teste manda. */
function pendingWrite(mock: jest.Mock) {
  let finish: (error?: Error) => void = () => undefined;
  mock.mockImplementationOnce(
    () =>
      new Promise<void>((resolve, reject) => {
        finish = error => (error === undefined ? resolve() : reject(error));
      }),
  );
  return (error?: Error) => act(async () => finish(error));
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockHidden = new Set();
  mockLikePost.mockResolvedValue(undefined);
  mockUnlikePost.mockResolvedValue(undefined);
  mockRemoveMyLikeEntry.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root.unmount());
});

describe('usePostLikes', () => {
  it('should show the read count and whether I liked from my likes', async () => {
    await renderLikes(['p1']);

    expect(likeFor(post())).toMatchObject({ isLiked: true, count: 4 });
    expect(likeFor(post({ id: 'p2' }))).toMatchObject({ isLiked: false, count: 4 });
  });

  it('should mark the button and add 1 at once when liking', async () => {
    await renderLikes();
    const finish = pendingWrite(mockLikePost);

    await act(async () => likeFor(post()).onToggle());

    expect(likeFor(post())).toMatchObject({ isLiked: true, count: 5 });
    expect(mockLikePost).toHaveBeenCalledWith({
      likerUid: 'me',
      likerName: 'Eu',
      postAuthorUid: 'ana',
      postId: 'p1',
    });
    await finish();
    expect(likeFor(post())).toMatchObject({ isLiked: true, count: 5 });
  });

  it('should unmark and subtract 1 when unliking my like', async () => {
    await renderLikes(['p1']);

    await act(async () => likeFor(post()).onToggle());

    expect(likeFor(post())).toMatchObject({ isLiked: false, count: 3 });
    expect(mockUnlikePost).toHaveBeenCalledWith({ likerUid: 'me', postAuthorUid: 'ana', postId: 'p1' });
  });

  it('should end with the last of 5 rapid taps and write only once (no duplicate like)', async () => {
    await renderLikes();
    const finish = pendingWrite(mockLikePost);

    for (let tapIndex = 0; tapIndex < 5; tapIndex += 1) {
      await act(async () => likeFor(post()).onToggle());
    }
    expect(likeFor(post())).toMatchObject({ isLiked: true, count: 5 });
    await finish();

    expect(mockLikePost).toHaveBeenCalledTimes(1);
    expect(mockUnlikePost).not.toHaveBeenCalled();
    expect(likeFor(post())).toMatchObject({ isLiked: true, count: 5 });
  });

  it('should unlike after the like finishes when the last of 4 rapid taps is unlike', async () => {
    await renderLikes();
    const finish = pendingWrite(mockLikePost);

    for (let tapIndex = 0; tapIndex < 4; tapIndex += 1) {
      await act(async () => likeFor(post()).onToggle());
    }
    await finish();

    expect(mockLikePost).toHaveBeenCalledTimes(1);
    expect(mockUnlikePost).toHaveBeenCalledTimes(1);
    expect(likeFor(post())).toMatchObject({ isLiked: false, count: 4 });
  });

  it('should warn and change nothing without connection', async () => {
    mockIsConnected = false;
    await renderLikes();

    await act(async () => likeFor(post()).onToggle());

    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Sem conexão com a internet.' }),
    );
    expect(mockLikePost).not.toHaveBeenCalled();
    expect(likeFor(post())).toMatchObject({ isLiked: false, count: 4 });
  });

  it('should go back to the previous state with a message when the like is denied', async () => {
    await renderLikes();
    mockLikePost.mockRejectedValueOnce(denied());
    mockReadLikeState.mockResolvedValue({ postExists: true, isLiked: false });

    await act(async () => likeFor(post()).onToggle());

    expect(likeFor(post())).toMatchObject({ isLiked: false, count: 4 });
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Não foi possível curtir. Tente de novo.',
    });
  });

  it('should remove the post and its loose entry when it was deleted', async () => {
    await renderLikes();
    mockLikePost.mockRejectedValueOnce(denied());
    mockReadLikeState.mockResolvedValue({ postExists: false, isLiked: false });

    await act(async () => likeFor(post()).onToggle());

    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Este conteúdo não existe mais.' });
    expect(mockRemoveMyLikeEntry).toHaveBeenCalledWith('me', 'p1');
    expect(mockOnGone).toHaveBeenCalledWith('p1');
  });

  it('should follow the live post again once the write ended and its count changed', async () => {
    await renderLikes();

    await act(async () => likeFor(post()).onToggle());
    await act(async () => mockOnMyLikes(new Set(['p1'])));

    // Another person liked too: the live post brings 6.
    expect(likeFor(post({ likeCount: 6 }))).toMatchObject({ isLiked: true, count: 6 });
  });

  it('should open the list of who liked', async () => {
    await renderLikes();

    likeFor(post()).onOpenLikes();

    expect(mockNavigate).toHaveBeenCalledWith('PostLikes', { authorUid: 'ana', postId: 'p1' });
  });
});

describe('useLikesList', () => {
  let view: LikesListView;

  function ListProbe() {
    view = useLikesList('ana', 'p1');
    return null;
  }

  it('should show loading until the list is read', async () => {
    mockReadPostLikes.mockReturnValue(new Promise(() => undefined));
    await act(async () => root.render(<ListProbe />));

    expect(view.status).toBe('loading');
  });

  it('should hide blocked and deleted people and show the newest first', async () => {
    mockHidden = new Set(['frank']);
    mockReadPostLikes.mockResolvedValue([
      { uid: 'bob', authorName: 'Bob', createdAt: 1 },
      { uid: 'frank', authorName: 'Frank', createdAt: 3 },
      { uid: 'carol', authorName: 'Carol', createdAt: 2 },
    ]);
    await act(async () => root.render(<ListProbe />));

    expect(view.status === 'ready' && view.likes.map(like => like.uid)).toEqual(['carol', 'bob']);
  });

  it('should show the error and load again on retry', async () => {
    mockReadPostLikes.mockRejectedValueOnce(new Error('falhou'));
    mockReadPostLikes.mockResolvedValueOnce([]);
    await act(async () => root.render(<ListProbe />));
    expect(view.status).toBe('error');

    await act(async () => {
      if (view.status === 'error') view.retry();
    });

    expect(view).toEqual({ status: 'ready', likes: [] });
  });
});
