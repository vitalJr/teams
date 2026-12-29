// Seção "Postagens" do perfil (STEP-SOC-04, A35, FR-SOC-007, design social
// SOC-04): primeira página ao vivo, páginas anteriores, vazio e erro.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ProfilePostsList } from '../src/components/social/ProfilePostsList';
import { useProfilePosts } from '../src/hooks/useProfilePosts';
import type { Post } from '../src/lib/posts';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => Date.UTC(2026, 11, 29, 12) }));
jest.mock('../src/hooks/usePostPreview', () => ({
  usePostPreview: () => ({ state: { status: 'loading' }, retry: jest.fn() }),
}));
jest.mock('../src/hooks/usePostActions', () => ({
  usePostActions: () => ({
    menuFor: () => undefined,
    openPhoto: jest.fn(),
    openAuthor: jest.fn(),
    sheet: { isVisible: false, items: [], onClose: jest.fn() },
  }),
}));
jest.mock('../src/hooks/usePostLikes', () => ({
  usePostLikes: () => () => ({
    isLiked: false,
    count: 0,
    onToggle: jest.fn(),
    onOpenLikes: jest.fn(),
  }),
}));
type Live =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; data: { access: 'allowed'; value: Post[] } | { access: 'denied' } };
let mockLive: Live = { status: 'loading' };
jest.mock('../src/hooks/useGuardedSubscription', () => ({ useGuardedSubscription: () => mockLive }));
const mockReadOlder = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  readOlderPosts: (...args: unknown[]) => mockReadOlder(...args),
  subscribeLatestPosts: jest.fn(),
}));

const post = (id: string, createdAt: number): Post => ({
  id,
  authorUid: 'ana',
  text: `texto ${id}`,
  createdAt,
  likeCount: 0,
  commentCount: 0,
});
const page = (count: number, newestCreatedAt: number) =>
  Array.from({ length: count }, (_unused, postIndex) =>
    post(`p${newestCreatedAt - postIndex}`, newestCreatedAt - postIndex),
  );
const liveWith = (posts: Post[]): Live => ({ status: 'ready', data: { access: 'allowed', value: posts } });

let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const buttonWithText = (text: string) =>
  (root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onClick === 'function' &&
      textsOf(node).join('') === text,
  ) as any[])[0];

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockLive = { status: 'loading' };
});

afterEach(() => {
  act(() => root.unmount());
});

describe('ProfilePostsList', () => {
  async function renderList(isOwn: boolean) {
    await act(async () => {
      root.render(
        <ProfilePostsList authorUid="ana" authorName="Ana" isOwn={isOwn} header={<></>} />,
      );
    });
  }

  it('should show "Nenhuma postagem ainda." with "Nova postagem" on my profile', async () => {
    mockLive = liveWith([]);
    await renderList(true);

    expect(shownTexts()).toContain('Nenhuma postagem ainda.');
    await act(async () => buttonWithText('Nova postagem').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('NewPost');
  });

  it('should show only "Nenhuma postagem ainda." on a contact profile', async () => {
    mockLive = liveWith([]);
    await renderList(false);

    expect(shownTexts()).toContain('Nenhuma postagem ainda.');
    expect(buttonWithText('Nova postagem')).toBeUndefined();
  });

  it('should show the posts below the "Postagens" section, newest first', async () => {
    mockLive = liveWith([post('p1', 10), post('p2', 20)]);
    await renderList(false);

    const texts = shownTexts();
    expect(texts.indexOf('Postagens')).toBeLessThan(texts.indexOf('texto p2'));
    expect(texts.indexOf('texto p2')).toBeLessThan(texts.indexOf('texto p1'));
  });

  it('should show the error with retry in the section', async () => {
    const retry = jest.fn();
    mockLive = { status: 'error', message: 'Falhou.', retry };
    await renderList(false);

    expect(shownTexts()).toContain('Falhou.');
  });

  it('should hide the section when access is denied', async () => {
    mockLive = { status: 'ready', data: { access: 'denied' } };
    await renderList(false);

    expect(shownTexts()).not.toContain('Postagens');
  });
});

describe('useProfilePosts', () => {
  let result: ReturnType<typeof useProfilePosts>;
  function Probe() {
    result = useProfilePosts('ana');
    return null;
  }
  async function renderProbe() {
    await act(async () => {
      root.render(<Probe />);
    });
  }
  const readyView = () => {
    if (result.view.status !== 'ready') throw new Error(result.view.status);
    return result.view;
  };

  it('should not offer more with fewer than 20 posts', async () => {
    mockLive = liveWith(page(5, 100));
    await renderProbe();

    expect(readyView().hasMore).toBe(false);
  });

  it('should load the 20 before the oldest shown', async () => {
    mockLive = liveWith(page(20, 100));
    mockReadOlder.mockResolvedValueOnce(page(3, 80));
    await renderProbe();

    await act(async () => {
      await result.loadMore();
    });

    expect(mockReadOlder).toHaveBeenCalledWith('ana', expect.objectContaining({ id: 'p81' }));
    expect(readyView().posts).toHaveLength(23);
    expect(readyView().hasMore).toBe(false);
  });

  it('should keep the posts and show an error when the next page fails', async () => {
    mockLive = liveWith(page(20, 100));
    mockReadOlder.mockRejectedValueOnce(new Error('network'));
    await renderProbe();

    await act(async () => {
      await result.loadMore();
    });

    expect(readyView().posts).toHaveLength(20);
    expect(readyView().loadMoreError).not.toBeNull();
  });

  it('should drop a deleted post at once', async () => {
    mockLive = liveWith([post('p2', 20), post('p1', 10)]);
    await renderProbe();

    act(() => result.removeLocally('p2'));

    expect(readyView().posts.map(item => item.id)).toEqual(['p1']);
  });
});
