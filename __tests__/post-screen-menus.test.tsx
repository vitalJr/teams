// Menus da Postagem (STEP-SOC-06 e STEP-SOC-09): no comentário, "Apagar
// comentário" para o autor e o dono da postagem e "Denunciar" no comentário
// de outra pessoa; o "…" da postagem leva o nome do autor ao menu.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import type { Comment } from '../src/lib/comments';
import type { Post } from '../src/lib/posts';
import { PostScreen } from '../src/screens/social/PostScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@react-navigation/elements', () => ({ useHeaderHeight: () => 0 }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => 1 }));
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUser: () => false,
  useWasDeletedWhileOpen: () => false,
}));
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({ status: 'ready', data: [{ id: 'ana', name: 'ana', email: '', createdAt: 1 }] }),
}));
let mockPost: Post;
jest.mock('../src/hooks/usePost', () => ({
  usePost: () => ({ status: 'ready', data: { access: 'allowed', value: mockPost } }),
}));
const mockMenuFor = jest.fn((..._args: unknown[]) => undefined);
jest.mock('../src/hooks/usePostActions', () => ({
  usePostActions: () => ({
    menuFor: (...args: unknown[]) => mockMenuFor(...args),
    reportFor: () => undefined,
    openPhoto: jest.fn(),
    sheet: { isVisible: false, items: [], onClose: jest.fn() },
  }),
}));
jest.mock('../src/hooks/usePostAuthors', () => ({
  usePostAuthors: () => () => ({ name: 'Ana Souza', canOpen: true }),
}));
jest.mock('../src/hooks/useAuthorDisplay', () => ({
  useAuthorDisplay: () => (item: { authorName: string }) => ({ name: item.authorName, isContact: false }),
}));
let mockComments: Comment[] = [];
jest.mock('../src/hooks/usePostComments', () => ({
  usePostComments: () => ({
    status: 'ready',
    comments: mockComments,
    arrivedIds: new Set(),
    hasMore: false,
    isLoadingMore: false,
    loadMoreError: null,
    loadMore: jest.fn(),
  }),
}));
jest.mock('../src/hooks/usePostLikes', () => ({ usePostLikes: () => () => ({}) }));
const mockRequestDelete = jest.fn();
jest.mock('../src/hooks/useDeleteComment', () => ({ useDeleteComment: () => mockRequestDelete }));
jest.mock('../src/hooks/useSendComment', () => ({ useSendComment: () => ({ send: jest.fn(), isSending: false }) }));
const mockOpenReport = jest.fn();
jest.mock('../src/hooks/useReportItem', () => ({
  useReportItem: () => (target: unknown) => ({
    label: 'Denunciar',
    icon: 'flag-outline',
    isDestructive: true,
    onPress: () => mockOpenReport(target),
  }),
}));
let mockCommentMenuFor: (comment: Comment) => (() => void) | undefined = () => undefined;
jest.mock('../src/components/social/CommentList', () => ({
  CommentList: (props: any) => {
    mockCommentMenuFor = props.menuFor;
    return props.header;
  },
}));
jest.mock('../src/components/social/PostCard', () => ({ PostCard: () => null }));
jest.mock('../src/components/chat/MessageComposer', () => ({ MessageComposer: () => null }));
const mockSheets: any[] = [];
jest.mock('../src/components/ui/ActionSheet', () => ({
  ActionSheet: (props: any) => {
    mockSheets.push(props);
    return null;
  },
}));

const comment = (id: string, authorUid: string, authorName: string): Comment => ({
  id,
  authorUid,
  authorName,
  text: `texto ${id}`,
  createdAt: 1,
});
const fromBob = comment('c1', 'bob', 'Bob');
const mine = comment('c2', 'me', 'Eu');
let root: Root;

/** O `ActionSheet` dos comentários é o primeiro da tela; o último render vale. */
const commentSheet = () => mockSheets.filter((_props, sheetIndex) => sheetIndex % 2 === 0).at(-1);

async function renderScreen() {
  await act(async () => {
    root.render(
      <PostScreen
        {...({
          navigation: { setOptions: jest.fn(), goBack: jest.fn(), push: jest.fn() },
          route: { key: 'P', name: 'Post', params: { authorUid: mockPost.authorUid, postId: mockPost.id } },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockSheets.length = 0;
  mockPost = { id: 'p1', authorUid: 'ana', text: 'Praia', createdAt: 1, likeCount: 0, commentCount: 2 };
  mockComments = [fromBob, mine];
});

afterEach(() => {
  act(() => root.unmount());
});

it('should pass the author name to the post menu', async () => {
  await renderScreen();
  expect(mockMenuFor).toHaveBeenCalledWith(mockPost, 'Ana Souza');
});

it('should offer only "Denunciar" on a comment of another person on someone else’s post', async () => {
  await renderScreen();
  await act(async () => mockCommentMenuFor(fromBob)?.());
  expect(commentSheet().items.map((item: any) => item.label)).toEqual(['Denunciar']);
  await act(async () => commentSheet().items[0].onPress());
  expect(mockOpenReport).toHaveBeenCalledWith({
    contentType: 'comment',
    authorUid: 'bob',
    authorName: 'Bob',
    ownerUid: 'ana',
    contentId: 'c1',
    postId: 'p1',
    text: 'texto c1',
  });
});

it('should offer only "Apagar comentário" on my own comment', async () => {
  await renderScreen();
  await act(async () => mockCommentMenuFor(mine)?.());
  expect(commentSheet().items.map((item: any) => item.label)).toEqual(['Apagar comentário']);
});

it('should offer "Apagar comentário" and "Denunciar" on a comment on my post', async () => {
  mockPost = { ...mockPost, authorUid: 'me' };
  await renderScreen();
  await act(async () => mockCommentMenuFor(fromBob)?.());
  expect(commentSheet().items.map((item: any) => item.label)).toEqual(['Apagar comentário', 'Denunciar']);
});
