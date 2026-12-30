// Novidades e cartões de postagem (STEP-SOC-04, FR-SOC-008/009/016, design
// social SOC-04): estados da aba, "O que há de novo?", "Novas postagens",
// PostCard e o avatar "Meu perfil".
import React, { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { MyProfileButton } from '../src/components/social/MyProfileButton';
import { PostCard } from '../src/components/social/PostCard';
import type { FeedView } from '../src/hooks/useFeed';
import type { Post } from '../src/lib/posts';
import { FeedTab } from '../src/screens/home/FeedTab';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => Date.UTC(2026, 11, 29, 12) }));
jest.mock('../src/hooks/usePostPreview', () => ({
  usePostPreview: () => ({ state: { status: 'loaded', uri: 'data:image/jpeg;base64,P' }, retry: jest.fn() }),
}));
jest.mock('../src/hooks/usePostAuthors', () => ({
  usePostAuthors: () => (post: { authorUid: string }) =>
    post.authorUid === 'me' ? { name: 'Eu', canOpen: true } : { name: 'Bob', canOpen: true },
}));
const mockMenuFor = jest.fn();
const mockOpenPhoto = jest.fn();
jest.mock('../src/hooks/usePostActions', () => ({
  usePostActions: () => ({
    menuFor: mockMenuFor,
    openPhoto: mockOpenPhoto,
    openAuthor: jest.fn(),
    sheet: { isVisible: false, items: [], onClose: jest.fn() },
  }),
}));
const mockToggleLike = jest.fn();
const mockOpenLikes = jest.fn();
jest.mock('../src/hooks/usePostLikes', () => ({
  usePostLikes: () => (post: { likeCount: number }) => ({
    isLiked: post.likeCount > 0,
    count: post.likeCount,
    onToggle: mockToggleLike,
    onOpenLikes: mockOpenLikes,
  }),
}));
let mockView: FeedView = { status: 'loading' };
const mockLoadMore = jest.fn();
const mockShowNewPosts = jest.fn();
jest.mock('../src/hooks/useFeed', () => ({
  useFeed: () => ({
    view: mockView,
    loadMore: mockLoadMore,
    showNewPosts: mockShowNewPosts,
    removeLocally: jest.fn(),
  }),
}));

const post = (id: string, extra: Partial<Post> = {}): Post => ({
  id,
  authorUid: 'bob',
  text: `texto ${id}`,
  createdAt: Date.UTC(2026, 11, 29, 10),
  likeCount: 0,
  commentCount: 0,
  ...extra,
});
const ready = (posts: Post[], extra: Partial<Extract<FeedView, { status: 'ready' }>> = {}): FeedView => ({
  status: 'ready',
  items: posts.map(item => ({ entry: { id: item.id, authorUid: item.authorUid, createdAt: item.createdAt }, post: item })),
  hasMore: false,
  isLoadingMore: false,
  loadMoreError: null,
  newPostsCount: 0,
  ...extra,
});

let root: Root;
const navigate = jest.fn();

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const buttonLabeled = (label: string) =>
  findAll(
    node =>
      node.props?.accessibilityRole === 'button' &&
      node.props?.accessibilityLabel === label &&
      typeof node.props?.onClick === 'function',
  )[0];
const buttonWithText = (text: string) =>
  findAll(
    node =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onClick === 'function' &&
      textsOf(node).join('').includes(text),
  )[0];

async function renderFeedTab() {
  await act(async () => {
    root.render(<FeedTab {...({ navigation: { navigate }, route: { key: 'F', name: 'Feed' } } as any)} />);
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockView = { status: 'loading' };
  mockMenuFor.mockReturnValue(undefined);
  mockShowNewPosts.mockResolvedValue(undefined);
  mockLoadMore.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root.unmount());
});

describe('FeedTab', () => {
  it('should show the skeleton while loading', async () => {
    await renderFeedTab();

    expect(shownTexts()).not.toContain('Nada por aqui ainda');
    expect(shownTexts()).not.toContain('O que há de novo?');
  });

  it('should show the error with retry', async () => {
    const retry = jest.fn();
    mockView = { status: 'error', message: 'Tente de novo.', retry };
    await renderFeedTab();

    expect(shownTexts()).toContain('Não foi possível carregar as novidades');
    act(() => buttonWithText('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalled();
  });

  it('should point to the conversations icon when the feed fails (S-SOC-18)', async () => {
    mockView = { status: 'error', message: 'Tente de novo.', retry: jest.fn() };
    await renderFeedTab();

    expect(shownTexts()).toContain('Tente de novo. Suas conversas continuam no ícone acima.');
  });

  it('should show the empty state with "Nova postagem"', async () => {
    mockView = ready([]);
    await renderFeedTab();

    expect(shownTexts()).toContain('Nada por aqui ainda');
    act(() => buttonWithText('Nova postagem').props.onClick());
    expect(navigate).toHaveBeenCalledWith('NewPost', undefined);
  });

  it('should show the prompt card first and the posts newest first', async () => {
    mockView = ready([post('p2'), post('p1')]);
    await renderFeedTab();

    const texts = shownTexts();
    expect(texts.indexOf('O que há de novo?')).toBeLessThan(texts.indexOf('texto p2'));
    expect(texts.indexOf('texto p2')).toBeLessThan(texts.indexOf('texto p1'));
  });

  it('should show the like footer of each post and wire its taps (STEP-SOC-05)', async () => {
    mockView = ready([post('p1', { likeCount: 12 })]);
    await renderFeedTab();

    expect(shownTexts()).toContain('12 curtidas');
    await act(async () => buttonLabeled('Curtir').props.onClick());
    await act(async () => buttonLabeled('12 curtidas, ver quem curtiu').props.onClick());

    expect(mockToggleLike).toHaveBeenCalledTimes(1);
    expect(mockOpenLikes).toHaveBeenCalledTimes(1);
  });

  it('should open the new post from the prompt card, and with the gallery from its image icon', async () => {
    mockView = ready([post('p1')]);
    await renderFeedTab();

    act(() => buttonLabeled('Nova postagem').props.onClick());
    act(() => buttonLabeled('Nova postagem com foto').props.onClick());

    expect(navigate).toHaveBeenNthCalledWith(1, 'NewPost', undefined);
    expect(navigate).toHaveBeenNthCalledWith(2, 'NewPost', { source: 'library' });
  });

  it('should show "Novas postagens" only when contacts posted, and load them on tap', async () => {
    mockView = ready([post('p1')], { newPostsCount: 2 });
    await renderFeedTab();

    act(() => buttonWithText('Novas postagens').props.onClick());

    expect(mockShowNewPosts).toHaveBeenCalled();
  });

  it('should announce "Novas postagens" once when new posts arrive with the tab open (R-SOC-3)', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockView = ready([post('p1')]);
    await renderFeedTab();
    mockView = ready([post('p1')], { newPostsCount: 1 });
    await renderFeedTab();
    mockView = ready([post('p1')], { newPostsCount: 2 });
    await renderFeedTab();

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Novas postagens');
    announce.mockRestore();
  });

  it('should not announce "Novas postagens" when the tab opens with them already waiting', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    mockView = ready([post('p1')], { newPostsCount: 2 });
    await renderFeedTab();

    expect(announce).not.toHaveBeenCalled();
    announce.mockRestore();
  });

  it('should not show "Novas postagens" without new posts', async () => {
    mockView = ready([post('p1')]);
    await renderFeedTab();

    expect(shownTexts()).not.toContain('Novas postagens');
  });

  it('should show the load more error with retry at the end of the list', async () => {
    mockView = ready([post('p1')], { hasMore: true, loadMoreError: 'Falhou.' });
    await renderFeedTab();

    expect(shownTexts()).toContain('Falhou.');
  });
});

describe('PostCard', () => {
  async function renderCard(props: Partial<React.ComponentProps<typeof PostCard>> = {}) {
    await act(async () => {
      root.render(
        <PostCard
          post={post('p1')}
          authorName="Bob"
          dateText="Hoje, 10:00"
          onOpenPhoto={jest.fn()}
          {...props}
        />,
      );
    });
  }

  it('should show the author, the date and the text', async () => {
    await renderCard();

    expect(shownTexts()).toContain('Bob');
    expect(shownTexts()).toContain('Hoje, 10:00');
    expect(shownTexts()).toContain('texto p1');
  });

  it('should not show "…" on a post of another person (until SOC-09)', async () => {
    await renderCard();

    expect(buttonLabeled('Mais opções')).toBeUndefined();
  });

  it('should show "…" when there is an action', async () => {
    const onOpenMenu = jest.fn();
    await renderCard({ onOpenMenu });

    act(() => buttonLabeled('Mais opções').props.onClick());
    expect(onOpenMenu).toHaveBeenCalled();
  });

  it('should show the photo and open it on tap', async () => {
    const onOpenPhoto = jest.fn();
    await renderCard({ post: post('p1', { photo: { width: 800, height: 600 } }), onOpenPhoto });

    const photo = findAll(
      node => node.props?.accessibilityRole === 'imagebutton' && typeof node.props?.onClick === 'function',
    )[0];
    expect(photo.props.accessibilityLabel).toBe('Foto da postagem de Bob');
    act(() => photo.props.onClick());
    expect(onOpenPhoto).toHaveBeenCalled();
  });

  it('should read the whole post as one element', async () => {
    await renderCard({ post: post('p1', { photo: { width: 800, height: 600 } }) });

    expect(
      findAll(node => node.props?.accessibilityLabel === 'Postagem de Bob, Hoje, 10:00, texto p1, com foto'),
    ).not.toHaveLength(0);
  });
});

describe('MyProfileButton', () => {
  async function renderButton(pendingCount: number) {
    await act(async () => {
      root.render(<MyProfileButton uid="me" name="Eu" pendingCount={pendingCount} onPress={jest.fn()} />);
    });
  }

  it('should show a dot and read the pending testimonials', async () => {
    await renderButton(2);

    expect(buttonLabeled('Meu perfil, 2 depoimentos pendentes')).toBeDefined();
    expect(findAll(node => node.props?.testID === 'my-profile-dot')).not.toHaveLength(0);
  });

  it('should show no dot without pending testimonials', async () => {
    await renderButton(0);

    expect(buttonLabeled('Meu perfil')).toBeDefined();
    expect(findAll(node => node.props?.testID === 'my-profile-dot')).toHaveLength(0);
  });
});
