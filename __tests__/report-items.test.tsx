// "Denunciar" nos menus (STEP-SOC-09, design social SOC-09): o item abre o
// modal com o conteúdo, e as postagens de outras pessoas ganham "…" só com
// "Denunciar"; a minha continua só com "Apagar postagem".
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { PostCard } from '../src/components/social/PostCard';
import { usePostActions } from '../src/hooks/usePostActions';
import { useReportItem } from '../src/hooks/useReportItem';
import type { Post } from '../src/lib/posts';
import type { ReportTarget } from '../src/lib/reports';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/components/social/PostPhoto', () => ({ PostPhoto: () => null }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, dispatch: jest.fn() }),
  StackActions: { push: jest.fn() },
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
const mockRequestDelete = jest.fn();
jest.mock('../src/hooks/useDeletePost', () => ({ useDeletePost: () => mockRequestDelete }));

const post = (authorUid: string, extra: Partial<Post> = {}): Post => ({
  id: 'p1',
  authorUid,
  text: 'Praia',
  createdAt: 1,
  likeCount: 0,
  commentCount: 0,
  ...extra,
});

let root: Root;
let actions: ReturnType<typeof usePostActions>;
let reportItem: ReturnType<typeof useReportItem>;

function Probe() {
  actions = usePostActions(jest.fn());
  reportItem = useReportItem();
  return null;
}

beforeEach(async () => {
  root = createRoot();
  jest.clearAllMocks();
  await act(async () => root.render(<Probe />));
});

afterEach(() => {
  act(() => root.unmount());
});

describe('useReportItem', () => {
  const target: ReportTarget = {
    contentType: 'scrap',
    authorUid: 'bob',
    authorName: 'Bob',
    ownerUid: 'alice',
    contentId: 's1',
    text: 'oi',
  };

  it('should be a destructive "Denunciar" item with the flag icon', () => {
    expect(reportItem(target)).toMatchObject({
      label: 'Denunciar',
      icon: 'flag-outline',
      isDestructive: true,
    });
  });

  it('should open the Report modal with the content', () => {
    reportItem(target).onPress();
    expect(mockNavigate).toHaveBeenCalledWith('Report', target);
  });
});

describe('usePostActions menu', () => {
  it('should offer only "Apagar postagem" on my post', async () => {
    await act(async () => actions.menuFor(post('me'), 'Eu')?.());
    expect(actions.sheet.isVisible).toBe(true);
    expect(actions.sheet.items.map(item => item.label)).toEqual(['Apagar postagem']);
  });

  it('should give the post of another person "…" with only "Denunciar"', async () => {
    const open = actions.menuFor(post('bob'), 'Bob');
    expect(open).toBeDefined();
    await act(async () => open?.());
    expect(actions.sheet.items.map(item => item.label)).toEqual(['Denunciar']);
  });

  it('should report the post with its text and the photo flag', async () => {
    await act(async () => actions.menuFor(post('bob', { photo: { width: 4, height: 3 } }), 'Bob')?.());
    await act(async () => actions.sheet.items[0]?.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('Report', {
      contentType: 'post',
      authorUid: 'bob',
      authorName: 'Bob',
      ownerUid: 'bob',
      contentId: 'p1',
      text: 'Praia',
      hasPhoto: true,
    });
  });

  it('should give "Denunciar" to the screen reader only on the post of another person', async () => {
    expect(actions.reportFor(post('me'), 'Eu')).toBeUndefined();
    actions.reportFor(post('bob'), 'Bob')?.();
    expect(mockNavigate).toHaveBeenCalledWith('Report', expect.objectContaining({ contentType: 'post', authorUid: 'bob' }));
  });

  it('should close the menu', async () => {
    await act(async () => actions.menuFor(post('bob'), 'Bob')?.());
    await act(async () => actions.sheet.onClose());
    expect(actions.sheet.isVisible).toBe(false);
    expect(actions.sheet.items).toEqual([]);
  });
});

describe('PostCard accessibility actions', () => {
  it('should offer "Denunciar" to the screen reader when the post can be reported', async () => {
    const onReport = jest.fn();
    await act(async () =>
      root.render(
        <PostCard post={post('bob')} authorName="Bob" dateText="hoje" onOpenPhoto={jest.fn()} onReport={onReport} />,
      ),
    );
    const card = (root.container.queryAll(
      (node: any) => node.props?.accessible && typeof node.props?.onAccessibilityAction === 'function',
    ) as any[])[0];
    expect(card.props.accessibilityActions.map((action: any) => action.name)).toContain('Denunciar');
    await act(async () => card.props.onAccessibilityAction({ nativeEvent: { actionName: 'Denunciar' } }));
    expect(onReport).toHaveBeenCalledTimes(1);
  });
});
