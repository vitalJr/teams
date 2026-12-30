// Visualizador da foto da postagem (A36) aberto pelo álbum (STEP-SOC-07,
// FR-SOC-013): texto da postagem, "Ver postagem" e a postagem apagada.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ViewerBottomBar } from '../src/components/chat/ImageViewerBars';
import { PostPhotoViewerScreen } from '../src/screens/social/PostPhotoViewerScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-navigation/native', () => ({
  StackActions: {
    replace: (name: string, params: unknown) => ({ type: 'REPLACE', name, params }),
  },
}));
jest.mock('../src/components/chat/ZoomableImage', () => ({ ZoomableImage: () => null }));
jest.mock('../src/hooks/useBlockingOverlay', () => ({ useBlockingOverlay: jest.fn() }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../src/hooks/useScreenReaderEnabled', () => ({ useScreenReaderEnabled: () => false }));
jest.mock('../src/hooks/usePostPhoto', () => ({
  usePostPhoto: () => ({
    status: 'loaded',
    uri: 'data:image/jpeg;base64,FULL',
    retry: jest.fn(),
    markBroken: jest.fn(),
  }),
}));
type Live =
  | { status: 'loading' }
  | { status: 'ready'; data: { access: 'allowed'; value: unknown } | { access: 'denied' } };
let mockLive: Live = { status: 'loading' };
const mockUsePost = jest.fn((..._args: unknown[]) => mockLive);
jest.mock('../src/hooks/usePost', () => ({
  usePost: (...args: unknown[]) => mockUsePost(...args),
}));
const mockForgetPostImages = jest.fn();
jest.mock('../src/modules/social/post-images', () => ({
  forgetPostImages: (...args: unknown[]) => mockForgetPostImages(...args),
}));

const CREATED_AT = new Date(2026, 11, 29, 9, 30).getTime();
const albumParams = {
  authorUid: 'ana',
  postId: 'p1',
  authorName: 'Ana Souza',
  createdAt: CREATED_AT,
  source: 'album' as const,
};
const livePost = (text?: string): Live => ({
  status: 'ready',
  data: {
    access: 'allowed',
    value: { id: 'p1', authorUid: 'ana', text, createdAt: CREATED_AT, likeCount: 0, commentCount: 0 },
  },
});

const goBack = jest.fn();
const dispatch = jest.fn();
let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const seePostButton = () =>
  (root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onClick === 'function' &&
      textsOf(node).join('') === 'Ver postagem',
  ) as any[])[0];

async function renderViewer(params: Record<string, unknown>) {
  await act(async () => {
    root.render(
      <PostPhotoViewerScreen
        {...({
          navigation: { goBack, dispatch },
          route: { key: 'PostPhotoViewer', name: 'PostPhotoViewer', params },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockLive = { status: 'loading' };
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('PostPhotoViewerScreen opened from the album', () => {
  it('should show the post text, the author and the date', async () => {
    mockLive = livePost('Primeira trilha do ano');
    await renderViewer(albumParams);

    expect(mockUsePost).toHaveBeenCalledWith('ana', 'p1', true);
    expect(shownTexts()).toContain('Primeira trilha do ano');
    expect(shownTexts()).toContain('Ana Souza · ');
  });

  it('should open the post in place of the viewer from "Ver postagem"', async () => {
    mockLive = livePost('Oi');
    await renderViewer(albumParams);

    await act(async () => seePostButton().props.onClick());

    expect(dispatch).toHaveBeenCalledWith({
      type: 'REPLACE',
      name: 'Post',
      params: { authorUid: 'ana', postId: 'p1' },
    });
  });

  it('should open the post only once on repeated taps', async () => {
    mockLive = livePost('Oi');
    await renderViewer(albumParams);

    await act(async () => seePostButton().props.onClick());
    await act(async () => seePostButton().props.onClick());

    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it('should offer "Ver postagem" while the post is still loading', async () => {
    await renderViewer(albumParams);

    expect(seePostButton()).toBeDefined();
    expect(goBack).not.toHaveBeenCalled();
  });

  it('should close and drop the photo from the album when the post was deleted', async () => {
    mockLive = { status: 'ready', data: { access: 'allowed', value: null } };
    await renderViewer(albumParams);

    expect(mockForgetPostImages).toHaveBeenCalledWith('ana', 'p1');
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('should close when access ends with the viewer open', async () => {
    mockLive = { status: 'ready', data: { access: 'denied' } };
    await renderViewer(albumParams);

    expect(goBack).toHaveBeenCalledTimes(1);
    expect(mockForgetPostImages).not.toHaveBeenCalled();
  });
});

describe('PostPhotoViewerScreen opened from a post card', () => {
  it('should keep the text it was opened with and not offer "Ver postagem"', async () => {
    await renderViewer({
      authorUid: 'ana',
      postId: 'p1',
      authorName: 'Ana Souza',
      text: 'Texto do cartão',
      createdAt: CREATED_AT,
    });

    expect(mockUsePost).toHaveBeenCalledWith('ana', 'p1', false);
    expect(shownTexts()).toContain('Texto do cartão');
    expect(seePostButton()).toBeUndefined();
    expect(goBack).not.toHaveBeenCalled();
  });
});

describe('ViewerBottomBar (chat image viewer, unchanged)', () => {
  it('should read caption and details as one element and show no button', async () => {
    await act(async () => {
      root.render(
        <ViewerBottomBar
          caption="Legenda"
          metaLine="Ana · Hoje, 13:41"
          spokenDetails="Legenda. Ana, Hoje, 13:41"
        />,
      );
    });

    const details = root.container.queryAll(
      (node: any) => node.props?.accessibilityLabel === 'Legenda. Ana, Hoje, 13:41',
    );
    expect(details.length).toBeGreaterThan(0);
    expect(shownTexts()).toBe('Legenda|Ana · Hoje, 13:41');
    expect(seePostButton()).toBeUndefined();
  });
});
