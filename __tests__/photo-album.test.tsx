// Fotos, o álbum automático (STEP-SOC-07, FR-SOC-013, BR-SOC-009, A41):
// a consulta ao vivo com páginas de 12 e o cartão "Fotos" do perfil.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { PhotosCard } from '../src/components/social/PhotosCard';
import { usePhotoAlbum } from '../src/hooks/usePhotoAlbum';
import type { AlbumPhoto } from '../src/lib/photos';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => Date.UTC(2026, 11, 29, 12) }));
type Live =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; data: { access: 'allowed'; value: AlbumPhoto[] } | { access: 'denied' } };
let mockLive: Live = { status: 'loading' };
jest.mock('../src/hooks/useGuardedSubscription', () => ({
  useGuardedSubscription: () => mockLive,
}));
const mockReadOlder = jest.fn();
jest.mock('../src/modules/social/posts.service', () => ({
  readOlderPhotos: (...args: unknown[]) => mockReadOlder(...args),
  subscribeLatestPhotos: jest.fn(),
}));
const mockRememberPreviews = jest.fn();
let mockForgottenListener: ((authorUid: string, postId: string) => void) | null = null;
jest.mock('../src/modules/social/post-images', () => ({
  rememberPostPreviews: (...args: unknown[]) => mockRememberPreviews(...args),
  subscribeForgottenPosts: (listener: (authorUid: string, postId: string) => void) => {
    mockForgottenListener = listener;
    return () => {
      mockForgottenListener = null;
    };
  },
}));

const photo = (id: string, createdAt: number): AlbumPhoto => ({
  id,
  authorUid: 'ana',
  createdAt,
  image: `data:image/jpeg;base64,${id}`,
});
/** `count` fotos, a mais nova com `newestCreatedAt`, na ordem da consulta (mais antiga primeiro). */
const page = (count: number, newestCreatedAt: number) =>
  Array.from({ length: count }, (_unused, photoIndex) =>
    photo(`p${newestCreatedAt - photoIndex}`, newestCreatedAt - photoIndex),
  ).reverse();
const liveWith = (photos: AlbumPhoto[]): Live => ({
  status: 'ready',
  data: { access: 'allowed', value: photos },
});

let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const photoTiles = () =>
  findAll(
    node =>
      node.props?.accessibilityRole === 'imagebutton' && typeof node.props?.onClick === 'function',
  );
const buttonWithText = (text: string) =>
  findAll(
    node =>
      node.props?.accessibilityRole === 'button' &&
      typeof node.props?.onClick === 'function' &&
      textsOf(node).join('') === text,
  )[0];

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockLive = { status: 'loading' };
  mockForgottenListener = null;
});

afterEach(() => {
  act(() => root.unmount());
});

describe('usePhotoAlbum', () => {
  let result: ReturnType<typeof usePhotoAlbum>;
  function Probe() {
    result = usePhotoAlbum('ana');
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

  it('should show the 12 photos newest first', async () => {
    mockLive = liveWith(page(12, 100));
    await renderProbe();

    const ids = readyView().photos.map(item => item.id);
    expect(ids).toHaveLength(12);
    expect(ids[0]).toBe('p100');
    expect(ids[11]).toBe('p89');
  });

  it('should keep the received previews for the post list', async () => {
    const photos = page(2, 100);
    mockLive = liveWith(photos);
    await renderProbe();

    expect(mockRememberPreviews).toHaveBeenCalledWith(photos);
  });

  it('should be empty for a profile without photos', async () => {
    mockLive = liveWith([]);
    await renderProbe();

    expect(readyView().photos).toEqual([]);
    expect(readyView().hasMore).toBe(false);
  });

  it('should not offer more with fewer than 12 photos', async () => {
    mockLive = liveWith(page(11, 100));
    await renderProbe();

    expect(readyView().hasMore).toBe(false);
  });

  it('should load the 12 before the oldest shown and stop at the end', async () => {
    mockLive = liveWith(page(12, 100));
    mockReadOlder.mockResolvedValueOnce(page(5, 88));
    await renderProbe();

    await act(async () => {
      await result.loadMore();
    });

    expect(mockReadOlder).toHaveBeenCalledWith('ana', expect.objectContaining({ id: 'p89' }));
    expect(readyView().photos).toHaveLength(17);
    expect(readyView().photos[16]?.id).toBe('p84');
    expect(readyView().hasMore).toBe(false);
  });

  it('should keep offering more after a full older page', async () => {
    mockLive = liveWith(page(12, 100));
    mockReadOlder.mockResolvedValueOnce(page(12, 88));
    await renderProbe();

    await act(async () => {
      await result.loadMore();
    });

    expect(readyView().hasMore).toBe(true);
  });

  it('should keep the photos and show an error when the next page fails', async () => {
    mockLive = liveWith(page(12, 100));
    mockReadOlder.mockRejectedValueOnce(new Error('network'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderProbe();

    await act(async () => {
      await result.loadMore();
    });

    expect(readyView().photos).toHaveLength(12);
    expect(readyView().loadMoreError).not.toBeNull();
  });

  it('should drop the photo of a deleted post at once, even from an older page', async () => {
    mockLive = liveWith(page(12, 100));
    mockReadOlder.mockResolvedValueOnce(page(3, 88));
    await renderProbe();
    await act(async () => {
      await result.loadMore();
    });

    act(() => mockForgottenListener?.('ana', 'p87'));

    expect(readyView().photos.map(item => item.id)).not.toContain('p87');
    expect(readyView().photos).toHaveLength(14);
  });

  it('should ignore deleted posts of other people', async () => {
    mockLive = liveWith(page(2, 100));
    await renderProbe();

    act(() => mockForgottenListener?.('bob', 'p100'));

    expect(readyView().photos).toHaveLength(2);
  });

  it('should report the error with retry (also the first load offline)', async () => {
    const retry = jest.fn();
    mockLive = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderProbe();

    expect(result.view).toEqual({ status: 'error', message: 'Sem conexão com a internet.', retry });
  });

  it('should report denied when access ends', async () => {
    mockLive = { status: 'ready', data: { access: 'denied' } };
    await renderProbe();

    expect(result.view.status).toBe('denied');
  });
});

describe('PhotosCard', () => {
  async function renderCard() {
    await act(async () => {
      root.render(<PhotosCard ownerUid="ana" ownerName="Ana" />);
    });
    // A grade mede a própria largura antes de mostrar as fotos.
    const grid = findAll(node => typeof node.props?.onLayout === 'function')[0];
    if (grid !== undefined) {
      await act(async () => grid.props.onLayout({ nativeEvent: { layout: { width: 316 } } }));
    }
  }

  it('should show at most the 6 newest photos and "Ver todas"', async () => {
    mockLive = liveWith(page(12, 100));
    await renderCard();

    const tiles = photoTiles();
    expect(tiles).toHaveLength(6);
    expect(tiles[0].props.accessibilityLabel).toContain('Foto de Ana');
    expect(shownTexts()).toContain('Fotos');
    expect(buttonWithText('Ver todas')).toBeDefined();
  });

  it('should open "Fotos de {nome}" from "Ver todas"', async () => {
    mockLive = liveWith(page(3, 100));
    await renderCard();

    await act(async () => buttonWithText('Ver todas').props.onClick());

    expect(mockNavigate).toHaveBeenCalledWith('Photos', { ownerUid: 'ana', name: 'Ana' });
  });

  it('should open the tapped photo in the viewer with the post shortcut', async () => {
    mockLive = liveWith(page(3, 100));
    await renderCard();

    await act(async () => photoTiles()[0].props.onClick());

    expect(mockNavigate).toHaveBeenCalledWith('PostPhotoViewer', {
      authorUid: 'ana',
      postId: 'p100',
      authorName: 'Ana',
      createdAt: 100,
      source: 'album',
    });
  });

  it('should show "Nenhuma foto ainda." without "Ver todas" when empty', async () => {
    mockLive = liveWith([]);
    await renderCard();

    expect(shownTexts()).toContain('Nenhuma foto ainda.');
    expect(buttonWithText('Ver todas')).toBeUndefined();
  });

  it('should show the error with "Tentar de novo"', async () => {
    const retry = jest.fn();
    mockLive = { status: 'error', message: 'Falhou.', retry };
    await renderCard();

    expect(shownTexts()).toContain('Falhou.');
    await act(async () => buttonWithText('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalled();
  });

  it('should render nothing while loading or when access is denied', async () => {
    await renderCard();
    expect(shownTexts()).toBe('');

    mockLive = { status: 'ready', data: { access: 'denied' } };
    await renderCard();
    expect(shownTexts()).toBe('');
  });
});
