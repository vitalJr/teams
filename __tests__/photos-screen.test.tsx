// Tela "Fotos de {nome}" (STEP-SOC-07, FR-SOC-013, design social SOC-07):
// título, grade mais nova primeiro, "carregar mais", vazio, erro e acesso.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import type { PhotoAlbumView } from '../src/hooks/usePhotoAlbum';
import type { AlbumPhoto } from '../src/lib/photos';
import { PhotosScreen } from '../src/screens/social/PhotosScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
let mockIsOffline = false;
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => mockIsOffline }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => Date.UTC(2026, 11, 29, 12) }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
let mockContactIds = ['ana'];
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({
    status: 'ready',
    data: mockContactIds.map(id => ({ id, name: id, email: `${id}@x.com`, createdAt: 1 })),
    retry: jest.fn(),
  }),
}));
let mockIsOwnerDeleted = false;
jest.mock('../src/hooks/useDeletedUsers', () => ({
  useDeletedUser: () => mockIsOwnerDeleted,
  useWasDeletedWhileOpen: () => false,
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['ana', { name: 'Ana Souza' }], ['me', { name: 'Paula' }]]),
}));
let mockView: PhotoAlbumView;
const mockLoadMore = jest.fn(() => Promise.resolve());
jest.mock('../src/hooks/usePhotoAlbum', () => ({
  usePhotoAlbum: () => ({ view: mockView, loadMore: mockLoadMore }),
}));

const photo = (id: string, createdAt: number): AlbumPhoto => ({
  id,
  authorUid: 'ana',
  createdAt,
  image: `data:image/jpeg;base64,${id}`,
});
const ready = (changes: Partial<Extract<PhotoAlbumView, { status: 'ready' }>> = {}): PhotoAlbumView => ({
  status: 'ready',
  photos: [photo('p3', 30), photo('p2', 20), photo('p1', 10)],
  hasMore: false,
  isLoadingMore: false,
  loadMoreError: null,
  ...changes,
});

const setOptions = jest.fn();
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
      textsOf(node).join('').includes(text),
  )[0];

async function renderScreen(ownerUid = 'ana') {
  await act(async () => {
    root.render(
      <PhotosScreen
        {...({
          navigation: { setOptions },
          route: { key: 'Photos', name: 'Photos', params: { ownerUid, name: 'Ana' } },
        } as any)}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockView = ready();
  mockContactIds = ['ana'];
  mockIsOwnerDeleted = false;
  mockIsOffline = false;
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('PhotosScreen', () => {
  it('should be titled "Fotos de {nome}" on a contact profile', async () => {
    await renderScreen();
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Fotos de Ana Souza' });
  });

  it('should be titled "Minhas fotos" on my profile', async () => {
    await renderScreen('me');
    expect(setOptions).toHaveBeenLastCalledWith({ title: 'Minhas fotos' });
  });

  it('should show the photos newest first', async () => {
    await renderScreen();

    const labels = photoTiles().map(tile => tile.props.accessibilityLabel);
    expect(labels).toHaveLength(3);
    expect(labels[0]).toContain('Foto de Ana Souza');
  });

  it('should open the tapped photo in the viewer with the post shortcut', async () => {
    await renderScreen();

    await act(async () => photoTiles()[1].props.onClick());

    expect(mockNavigate).toHaveBeenCalledWith('PostPhotoViewer', {
      authorUid: 'ana',
      postId: 'p2',
      authorName: 'Ana Souza',
      createdAt: 20,
      source: 'album',
    });
  });

  it('should load the next page when reaching the end', async () => {
    mockView = ready({ hasMore: true });
    await renderScreen();

    const list = findAll(node => typeof node.props?.onEndReached === 'function')[0];
    await act(async () => list.props.onEndReached());

    expect(mockLoadMore).toHaveBeenCalled();
  });

  it('should show the next-page error with "Tentar de novo" and keep the photos', async () => {
    mockView = ready({ loadMoreError: 'Não foi possível carregar.' });
    await renderScreen();

    expect(shownTexts()).toContain('Não foi possível carregar.');
    expect(photoTiles()).toHaveLength(3);
    await act(async () => buttonWithText('Tentar de novo').props.onClick());
    expect(mockLoadMore).toHaveBeenCalled();
  });

  it('should show "Nenhuma foto ainda" when there are no photos', async () => {
    mockView = ready({ photos: [] });
    await renderScreen();

    expect(shownTexts()).toContain('Nenhuma foto ainda');
    expect(photoTiles()).toHaveLength(0);
  });

  it('should show the error with "Tentar de novo" (also the first load offline)', async () => {
    const retry = jest.fn();
    mockIsOffline = true;
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderScreen();

    expect(shownTexts()).toContain('Sem conexão com a internet.');
    await act(async () => buttonWithText('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalled();
  });

  it('should show "Vocês não são mais contatos." for a former contact', async () => {
    mockContactIds = [];
    await renderScreen();

    expect(shownTexts()).toContain('Vocês não são mais contatos.');
    expect(photoTiles()).toHaveLength(0);
  });

  it('should show the same note when access ends with the screen open', async () => {
    mockView = { status: 'denied' };
    await renderScreen();

    expect(shownTexts()).toContain('Vocês não são mais contatos.');
  });

  it('should show "Esta conta foi excluída." when the owner deleted the account', async () => {
    mockIsOwnerDeleted = true;
    await renderScreen();

    expect(shownTexts()).toContain('Esta conta foi excluída.');
  });
});
