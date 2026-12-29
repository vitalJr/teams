// Hooks das postagens (STEP-SOC-04): Novidades com páginas e "Novas postagens"
// (A34, FR-SOC-008), apagar postagem (FR-SOC-009, W39) e o formulário da Nova
// postagem (FR-SOC-007, BR-SOC-005).
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useDeletePost } from '../src/hooks/useDeletePost';
import { useFeed } from '../src/hooks/useFeed';
import { useNewPostForm } from '../src/hooks/useNewPostForm';
import { PHOTO_LIMIT_MESSAGE, type FeedEntry, type Post } from '../src/lib/posts';

let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockConfirm = jest.fn();
const mockReadFeedPage = jest.fn();
const mockSubscribeArrivals = jest.fn();
const mockResolve = jest.fn();
const mockDeletePost = jest.fn();
const mockReadFanOutReaders = jest.fn();
const mockForgetPostImages = jest.fn();
let mockHidden: ReadonlySet<string> = new Set();
let mockPhotoCount: number | null = 0;
const mockPublish = jest.fn();
const mockSetErrorMessage = jest.fn();
let mockPublishError: string | null = null;

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useHiddenAuthorIds', () => ({ useHiddenAuthorIds: () => mockHidden }));
jest.mock('../src/lib/confirm', () => ({
  confirmDestructive: (options: unknown) => mockConfirm(options),
}));
jest.mock('../src/modules/social/posts.service', () => ({
  readFeedPage: (...args: unknown[]) => mockReadFeedPage(...args),
  subscribeFeedArrivals: (...args: unknown[]) => mockSubscribeArrivals(...args),
  deletePost: (...args: unknown[]) => mockDeletePost(...args),
  readFanOutReaders: (...args: unknown[]) => mockReadFanOutReaders(...args),
}));
jest.mock('../src/modules/social/feed-flow', () => ({
  resolveFeedEntries: (...args: unknown[]) => mockResolve(...args),
}));
jest.mock('../src/modules/social/post-images', () => ({
  forgetPostImages: (...args: unknown[]) => mockForgetPostImages(...args),
}));
jest.mock('../src/hooks/usePhotoCount', () => ({ usePhotoCount: () => mockPhotoCount }));
jest.mock('../src/hooks/usePublishPost', () => ({
  usePublishPost: () => ({
    publish: mockPublish,
    isPublishing: false,
    errorMessage: mockPublishError,
    setErrorMessage: mockSetErrorMessage,
  }),
}));

const entry = (id: string, createdAt: number, authorUid = 'bob'): FeedEntry => ({ id, authorUid, createdAt });
const postOf = (feedEntry: FeedEntry): Post => ({
  id: feedEntry.id,
  authorUid: feedEntry.authorUid,
  text: 'Oi',
  createdAt: feedEntry.createdAt,
  likeCount: 0,
  commentCount: 0,
});
const entriesPage = (count: number, newestCreatedAt: number) =>
  Array.from({ length: count }, (_unused, entryIndex) =>
    entry(`p${newestCreatedAt - entryIndex}`, newestCreatedAt - entryIndex),
  );

let root: Root;
let feed: ReturnType<typeof useFeed>;
let onArrivals: (entries: FeedEntry[]) => void = () => undefined;

function FeedProbe() {
  feed = useFeed();
  return null;
}

const readyFeed = () => {
  if (feed.view.status !== 'ready') {
    throw new Error(`Esperava ready, veio ${feed.view.status}`);
  }
  return feed.view;
};

async function renderFeed() {
  await act(async () => {
    root.render(<FeedProbe />);
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  mockIsConnected = true;
  mockHidden = new Set();
  mockPhotoCount = 0;
  mockPublishError = null;
  mockReadFeedPage.mockResolvedValue([]);
  mockResolve.mockImplementation(async ({ entries }: { entries: FeedEntry[] }) =>
    entries.map(feedEntry => ({ entry: feedEntry, post: postOf(feedEntry) })),
  );
  mockSubscribeArrivals.mockImplementation((_uid: string, _after: number, onData: (entries: FeedEntry[]) => void) => {
    onArrivals = onData;
    return jest.fn();
  });
});

afterEach(() => {
  act(() => root.unmount());
});

describe('useFeed', () => {
  it('should show the most recent posts of the first page', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p2', 20), entry('p1', 10)]);
    await renderFeed();

    expect(readyFeed().items.map(item => item.post.id)).toEqual(['p2', 'p1']);
    expect(readyFeed().hasMore).toBe(false);
  });

  it('should be ready and empty without posts', async () => {
    await renderFeed();

    expect(readyFeed().items).toEqual([]);
  });

  it('should show an error with retry when the first page fails', async () => {
    mockReadFeedPage.mockRejectedValueOnce(new Error('network'));
    await renderFeed();

    expect(feed.view.status).toBe('error');
    await act(async () => {
      if (feed.view.status === 'error') feed.view.retry();
    });
    expect(feed.view.status).toBe('ready');
  });

  it('should show the offline error and load by itself when the connection comes back', async () => {
    mockIsConnected = false;
    await renderFeed();
    expect(feed.view).toMatchObject({ status: 'error', message: 'Sem conexão com a internet.' });

    mockIsConnected = true;
    await renderFeed();

    expect(feed.view.status).toBe('ready');
  });

  it('should load the next 20 from the oldest shown when reaching the end', async () => {
    mockReadFeedPage
      .mockResolvedValueOnce(entriesPage(20, 100))
      .mockResolvedValueOnce(entriesPage(5, 80));
    await renderFeed();
    expect(readyFeed().hasMore).toBe(true);

    await act(async () => {
      await feed.loadMore();
    });

    expect(mockReadFeedPage).toHaveBeenLastCalledWith('me', expect.objectContaining({ id: 'p81' }));
    expect(readyFeed().items).toHaveLength(25);
    expect(readyFeed().hasMore).toBe(false);
  });

  it('should keep the list and show an inline error when the next page fails', async () => {
    mockReadFeedPage.mockResolvedValueOnce(entriesPage(20, 100)).mockRejectedValueOnce(new Error('network'));
    await renderFeed();

    await act(async () => {
      await feed.loadMore();
    });

    expect(readyFeed().items).toHaveLength(20);
    expect(readyFeed().loadMoreError).not.toBeNull();
  });

  it('should count new posts of contacts without changing the list (FR-SOC-008)', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p1', 10)]);
    await renderFeed();
    expect(mockSubscribeArrivals).toHaveBeenCalledWith('me', 10, expect.any(Function), expect.any(Function));

    await act(async () => {
      onArrivals([entry('p2', 20)]);
    });

    expect(readyFeed().newPostsCount).toBe(1);
    expect(readyFeed().items.map(item => item.post.id)).toEqual(['p1']);
  });

  it('should show the new posts on top after tapping the notice', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p1', 10)]).mockResolvedValueOnce([entry('p2', 20), entry('p1', 10)]);
    await renderFeed();
    await act(async () => {
      onArrivals([entry('p2', 20)]);
    });

    await act(async () => {
      await feed.showNewPosts();
    });

    expect(readyFeed().items.map(item => item.post.id)).toEqual(['p2', 'p1']);
    expect(readyFeed().newPostsCount).toBe(0);
  });

  it('should not count new posts of hidden authors', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p1', 10)]);
    mockHidden = new Set(['blocked']);
    await renderFeed();

    await act(async () => {
      onArrivals([entry('p2', 20, 'blocked')]);
    });

    expect(readyFeed().newPostsCount).toBe(0);
  });

  it('should reload by itself when my own new post arrives', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p1', 10)]).mockResolvedValueOnce([entry('mine', 20, 'me'), entry('p1', 10)]);
    await renderFeed();

    await act(async () => {
      onArrivals([entry('mine', 20, 'me')]);
    });

    expect(readyFeed().items.map(item => item.post.id)).toEqual(['mine', 'p1']);
  });

  it('should hide a post removed locally', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p2', 20), entry('p1', 10)]);
    await renderFeed();

    act(() => feed.removeLocally('p2'));

    expect(readyFeed().items.map(item => item.post.id)).toEqual(['p1']);
  });

  it('should hide posts of an author blocked after loading', async () => {
    mockReadFeedPage.mockResolvedValueOnce([entry('p2', 20, 'carla'), entry('p1', 10)]);
    await renderFeed();

    mockHidden = new Set(['carla']);
    await renderFeed();

    expect(readyFeed().items.map(item => item.post.id)).toEqual(['p1']);
  });
});

describe('useDeletePost (FR-SOC-009, W39)', () => {
  let requestDelete: (post: Post) => void;
  const onDeleted = jest.fn();
  const myPost = postOf(entry('p1', 10, 'me'));

  function DeleteProbe() {
    requestDelete = useDeletePost(onDeleted);
    return null;
  }

  async function confirmDelete() {
    await act(async () => {
      root.render(<DeleteProbe />);
    });
    requestDelete(myPost);
    const options = mockConfirm.mock.calls[0]?.[0];
    await act(async () => {
      options.onConfirm();
    });
    return options;
  }

  beforeEach(() => {
    mockReadFanOutReaders.mockResolvedValue(['bob']);
    mockDeletePost.mockResolvedValue(undefined);
  });

  it('should ask with the destructive confirmation of the design', async () => {
    const options = await confirmDelete();

    expect(options).toMatchObject({
      title: 'Apagar postagem?',
      message: 'A postagem, a foto, as curtidas e os comentários somem para todos. Não é possível desfazer.',
      confirmLabel: 'Apagar',
    });
  });

  it('should delete for my current contacts, drop it from the list and confirm', async () => {
    await confirmDelete();

    expect(mockDeletePost).toHaveBeenCalledWith({ authorUid: 'me', post: myPost, readerUids: ['bob'] });
    expect(onDeleted).toHaveBeenCalledWith('p1');
    expect(mockForgetPostImages).toHaveBeenCalledWith('me', 'p1');
    expect(mockShowSnackbar).toHaveBeenCalledWith({ message: 'Postagem apagada.' });
  });

  it('should not write offline and tell it in a Snackbar', async () => {
    mockIsConnected = false;
    await confirmDelete();

    expect(mockDeletePost).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: 'Sem conexão com a internet.',
      icon: 'cloud-offline-outline',
    });
  });

  it('should keep the post and tell the failure', async () => {
    mockDeletePost.mockRejectedValueOnce(new Error('network'));
    await confirmDelete();

    expect(onDeleted).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith({
      message: expect.stringContaining('Não foi possível'),
    });
  });
});

describe('useNewPostForm (FR-SOC-007, BR-SOC-005)', () => {
  let form: ReturnType<typeof useNewPostForm>;
  const mockPick = jest.fn();
  const mockNotify = jest.fn();
  const PICKED = { uri: 'file:///photo.jpg', width: 100, height: 80 };

  function FormProbe({ opensLibrary = false }: { opensLibrary?: boolean }) {
    form = useNewPostForm({ opensLibrary, pick: mockPick, notifyPicker: mockNotify });
    return null;
  }

  async function renderForm(opensLibrary = false) {
    await act(async () => {
      root.render(<FormProbe opensLibrary={opensLibrary} />);
    });
  }

  beforeEach(() => {
    mockPick.mockResolvedValue({ status: 'picked', image: PICKED });
    mockPublish.mockResolvedValue(true);
  });

  it('should not allow publishing an empty post', async () => {
    await renderForm();

    expect(form.canPublish).toBe(false);
    expect(form.hasContent).toBe(false);
  });

  it('should allow publishing with text', async () => {
    await renderForm();
    await act(async () => form.setText('Oi'));

    expect(form.canPublish).toBe(true);
    expect(form.hasContent).toBe(true);
  });

  it('should keep the picked photo and allow publishing only it', async () => {
    await renderForm();
    await act(async () => form.choosePhoto('library'));

    expect(mockPick).toHaveBeenCalledWith('library');
    expect(form.photo).toEqual(PICKED);
    expect(form.canPublish).toBe(true);
  });

  it('should remove the picked photo', async () => {
    await renderForm();
    await act(async () => form.choosePhoto('camera'));
    await act(async () => form.removePhoto());

    expect(form.photo).toBeNull();
  });

  it('should show the limit warning instead of opening the picker at 50 photos', async () => {
    mockPhotoCount = 50;
    await renderForm();
    await act(async () => form.choosePhoto('library'));

    expect(mockPick).not.toHaveBeenCalled();
    expect(form.message).toEqual({ tone: 'warning', text: PHOTO_LIMIT_MESSAGE });
  });

  it('should explain a denied permission', async () => {
    mockPick.mockResolvedValueOnce({ status: 'permission-denied' });
    await renderForm();
    await act(async () => form.choosePhoto('camera'));

    expect(mockNotify).toHaveBeenCalledWith({ kind: 'permission', source: 'camera' });
    expect(form.photo).toBeNull();
  });

  it('should tell a picker that did not open', async () => {
    mockPick.mockResolvedValueOnce({ status: 'unavailable' });
    await renderForm();
    await act(async () => form.choosePhoto('camera'));

    expect(mockNotify).toHaveBeenCalledWith({ kind: 'unavailable' });
  });

  it('should keep nothing when the picker is cancelled', async () => {
    mockPick.mockResolvedValueOnce({ status: 'cancelled' });
    await renderForm();
    await act(async () => form.choosePhoto('library'));

    expect(form.photo).toBeNull();
    expect(mockNotify).not.toHaveBeenCalled();
  });

  it('should open the gallery once on start when asked', async () => {
    await renderForm(true);
    await renderForm(true);

    expect(mockPick).toHaveBeenCalledTimes(1);
    expect(mockPick).toHaveBeenCalledWith('library');
  });

  it('should publish the trimmed text with the photo', async () => {
    await renderForm();
    await act(async () => form.setText('  Oi  '));
    await act(async () => form.choosePhoto('library'));
    await act(async () => {
      await form.publish();
    });

    expect(mockPublish).toHaveBeenCalledWith('Oi', PICKED);
  });

  it('should show the publish error as an error message', async () => {
    mockPublishError = 'Não foi possível publicar. Tente de novo.';
    await renderForm();

    expect(form.message).toEqual({ tone: 'error', text: 'Não foi possível publicar. Tente de novo.' });
  });
});
