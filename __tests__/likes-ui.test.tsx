// Curtidas na tela (STEP-SOC-05, FR-SOC-010, design social SOC-05 e §10):
// botão "Curtir", rodapé do cartão e a tela "Curtidas".
import React, { act } from 'react';
import { StyleSheet } from 'react-native';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { LikeButton } from '../src/components/social/LikeButton';
import { PostLikesFooter } from '../src/components/social/PostLikesFooter';
import type { LikesListView } from '../src/hooks/useLikesList';
import { PostLikesScreen } from '../src/screens/social/PostLikesScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
let mockView: LikesListView = { status: 'loading' };
let mockIsOffline = false;
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => mockIsOffline }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../src/hooks/useLikesList', () => ({ useLikesList: () => mockView }));
jest.mock('../src/hooks/useAuthorDisplay', () => ({
  useAuthorDisplay: () => (item: { authorUid: string; authorName: string }) =>
    item.authorUid === 'bob'
      ? { name: 'Bob Lima', photo: 'data:image/jpeg;base64,B', isContact: true }
      : { name: item.authorName, isContact: false },
}));

let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const findAll = (predicate: (node: any) => boolean) => root.container.queryAll(predicate) as any[];
const pressableLabeled = (label: string) =>
  findAll(node => node.props?.accessibilityLabel === label && typeof node.props?.onClick === 'function')[0];
const iconNames = () =>
  findAll(node => node.type === 'Ionicons').map(node => node.props.name as string);

const offlineBannerIsShown = () =>
  (root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityElementsHidden !== undefined &&
      textsOf(node).join('').includes('Sem conexão. Tentando reconectar'),
  ) as any[])[0]?.props.accessibilityElementsHidden === false;

beforeEach(() => {
  root = createRoot();
  mockView = { status: 'loading' };

  mockIsOffline = false;
});

afterEach(() => {
  act(() => root.unmount());
});

describe('LikeButton', () => {
  it('should show the outlined thumb and not selected when not liked', async () => {
    await act(async () => root.render(<LikeButton isLiked={false} onPress={jest.fn()} />));

    expect(iconNames()).toEqual(['thumbs-up-outline']);
    expect(pressableLabeled('Curtir').props.accessibilityState).toMatchObject({ selected: false });
  });

  it('should show the filled thumb and selected when liked (the shape changes, not only the color)', async () => {
    await act(async () => root.render(<LikeButton isLiked onPress={jest.fn()} />));

    expect(iconNames()).toEqual(['thumbs-up']);
    expect(pressableLabeled('Curtir').props.accessibilityState).toMatchObject({ selected: true });
  });

  it('should call onPress on tap', async () => {
    const onPress = jest.fn();
    await act(async () => root.render(<LikeButton isLiked={false} onPress={onPress} />));

    await act(async () => pressableLabeled('Curtir').props.onClick());

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('PostLikesFooter', () => {
  const renderFooter = (count: number, onOpenLikes = jest.fn()) =>
    act(async () =>
      root.render(
        <PostLikesFooter isLiked={false} count={count} onToggle={jest.fn()} onOpenLikes={onOpenLikes} />,
      ),
    );

  it('should hide the count line with 0 likes', async () => {
    await renderFooter(0);

    expect(shownTexts()).not.toContain('curtida');
    expect(shownTexts()).toContain('Curtir');
  });

  it('should give the likes count a 48 tall touch area without hitSlop (R-SOC-5)', async () => {
    await renderFooter(12);

    const countButton = pressableLabeled('12 curtidas, ver quem curtiu');
    const style = StyleSheet.flatten(countButton.props.style);
    expect(style.minHeight).toBe(48);
    expect(countButton.props.hitSlop).toBeUndefined();
  });

  it('should show "1 curtida" in the singular', async () => {
    await renderFooter(1);

    expect(shownTexts()).toContain('1 curtida');
  });

  it('should open who liked from the count', async () => {
    const onOpenLikes = jest.fn();
    await renderFooter(12, onOpenLikes);

    await act(async () => pressableLabeled('12 curtidas, ver quem curtiu').props.onClick());

    expect(onOpenLikes).toHaveBeenCalledTimes(1);
  });
});

describe('PostLikesScreen', () => {
  const dispatch = jest.fn();
  const renderScreen = () =>
    act(async () =>
      root.render(
        <PostLikesScreen
          {...({
            navigation: { dispatch },
            route: { key: 'L', name: 'PostLikes', params: { authorUid: 'ana', postId: 'p1' } },
          } as any)}
        />,
      ),
    );

  it('should show the "Sem conexão" banner above the list when offline (R-SOC-2)', async () => {
    mockIsOffline = true;
    mockView = { status: 'ready', likes: [{ uid: 'bob', authorName: 'Bob', createdAt: 1 }] };
    await renderScreen();

    expect(offlineBannerIsShown()).toBe(true);
    expect(shownTexts()).toContain('Bob Lima');
  });

  it('should keep the "Sem conexão" banner hidden when online', async () => {
    mockView = { status: 'ready', likes: [] };
    await renderScreen();

    expect(offlineBannerIsShown()).toBe(false);
  });

  it('should show the error with retry', async () => {
    const retry = jest.fn();
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderScreen();

    expect(shownTexts()).toContain('Não foi possível carregar as curtidas');
    await act(async () => pressableLabeled('Tentar de novo')?.props.onClick());
    expect(retry).toHaveBeenCalled();
  });

  it('should show "Ninguém curtiu ainda." when the visible list is empty', async () => {
    mockView = { status: 'ready', likes: [] };
    await renderScreen();

    expect(shownTexts()).toContain('Ninguém curtiu ainda.');
  });

  it('should show contacts with a chevron that opens the profile', async () => {
    mockView = { status: 'ready', likes: [{ uid: 'bob', authorName: 'Bob', createdAt: 1 }] };
    await renderScreen();

    expect(shownTexts()).toContain('Bob Lima');
    expect(iconNames()).toContain('chevron-forward');
    await act(async () => pressableLabeled('Bob Lima').props.onClick());

    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'PUSH',
        payload: { name: 'ContactProfile', params: { contactId: 'bob', name: 'Bob Lima' } },
      }),
    );
  });

  it('should show non-contacts by the copied name, without chevron or tap', async () => {
    mockView = { status: 'ready', likes: [{ uid: 'rafa', authorName: 'Rafael Moura', createdAt: 1 }] };
    await renderScreen();

    expect(shownTexts()).toContain('Rafael Moura');
    expect(iconNames()).not.toContain('chevron-forward');
    const row = pressableLabeled('Rafael Moura');
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    expect(row.props.accessibilityRole).toBeUndefined();
  });
});
