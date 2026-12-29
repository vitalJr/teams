// Cartão "Recados" do perfil (STEP-SOC-02, design social §5): os 2 mais
// recentes, "Escrever recado" só no perfil de um contato e "Ver todos".
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { ScrapsCard } from '../src/components/social/ScrapsCard';
import type { ScrapsView } from '../src/hooks/useScraps';
import type { Scrap } from '../src/lib/scraps';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => new Date(2026, 11, 10, 15, 0).getTime() }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () => ({
    status: 'ready',
    data: [{ id: 'carla', name: 'Carla', email: 'c@x.com', createdAt: 1 }],
    retry: jest.fn(),
  }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['carla', { name: 'Carla Dias' }]]),
}));
let mockView: ScrapsView;
jest.mock('../src/hooks/useScraps', () => ({
  useScraps: () => ({ view: mockView, loadMore: jest.fn(), removeLocally: jest.fn() }),
}));
const mockNavigate = jest.fn();
const mockDispatch = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, dispatch: mockDispatch }),
  StackActions: { push: (name: string, params: unknown) => ({ type: 'PUSH', name, params }) },
}));

const scrap = (id: string, authorUid: string, createdAt: number): Scrap => ({
  id,
  authorUid,
  authorName: authorUid,
  text: `texto ${id}`,
  createdAt,
});

const ready = (scraps: Scrap[]): ScrapsView => ({
  status: 'ready',
  scraps,
  arrivedIds: new Set(),
  hasMore: false,
  isLoadingMore: false,
  loadMoreError: null,
});

let root: Root;

function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const buttonWithText = (text: string) =>
  root.container.queryAll(
    (node: any) => node.props?.accessibilityRole === 'button' && textsOf(node).join('') === text,
  )[0] as any;

async function renderCard(isOwn = false) {
  await act(async () => {
    root.render(<ScrapsCard ownerUid={isOwn ? 'me' : 'ana'} ownerName="Ana" isOwn={isOwn} />);
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockView = ready([scrap('s3', 'carla', 3), scrap('s2', 'rafael', 2), scrap('s1', 'carla', 1)]);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('ScrapsCard', () => {
  it('should show the title and only the 2 latest scraps', async () => {
    await renderCard();
    const texts = shownTexts();
    expect(texts).toContain('Recados');
    expect(texts).toContain('texto s3');
    expect(texts).toContain('texto s2');
    expect(texts).not.toContain('texto s1');
  });

  it('should open the screen with the field focused from "Escrever recado"', async () => {
    await renderCard();
    await act(async () => buttonWithText('Escrever recado').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('Scraps', {
      ownerUid: 'ana',
      name: 'Ana',
      focusComposer: true,
    });
  });

  it('should open all scraps from "Ver todos"', async () => {
    await renderCard();
    await act(async () => buttonWithText('Ver todos').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('Scraps', {
      ownerUid: 'ana',
      name: 'Ana',
      focusComposer: false,
    });
  });

  it('should not offer "Escrever recado" on my own profile (S-SOC-1)', async () => {
    await renderCard(true);
    expect(buttonWithText('Escrever recado')).toBeUndefined();
    expect(buttonWithText('Ver todos')).toBeDefined();
  });

  it('should show "Nenhum recado ainda." when empty', async () => {
    mockView = ready([]);
    await renderCard();
    expect(shownTexts()).toContain('Nenhum recado ainda.');
  });

  it('should open the profile of a contact author', async () => {
    await renderCard();
    const carla = root.container.queryAll(
      (node: any) => node.props?.onPress && textsOf(node).join('') === 'Carla Dias',
    )[0] as any;
    await act(async () => carla.props.onPress());
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'PUSH',
      name: 'ContactProfile',
      params: { contactId: 'carla', name: 'Carla Dias' },
    });
  });

  it('should render nothing while loading or when the access is denied', async () => {
    mockView = { status: 'loading' };
    await renderCard();
    expect(shownTexts()).toBe('');
    mockView = { status: 'denied' };
    await renderCard();
    expect(shownTexts()).toBe('');
  });

  it('should show the error with "Tentar de novo"', async () => {
    const retry = jest.fn();
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderCard();
    expect(shownTexts()).toContain('Sem conexão com a internet.');
    const retryAction = root.container.queryAll(
      (node: any) => node.props?.onClick && textsOf(node).join('') === 'Tentar de novo',
    )[0] as any;
    await act(async () => retryAction.props.onClick());
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
