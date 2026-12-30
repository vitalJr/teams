// "Visitantes recentes" (STEP-SOC-08, FR-SOC-014, design social SOC-08): o
// cartão do meu perfil e a tela com até 20 visitas dos últimos 30 dias.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { VisitorsCard } from '../src/components/social/VisitorsCard';
import type { RecentVisitorsView } from '../src/hooks/useRecentVisitors';
import { VisitorsScreen } from '../src/screens/social/VisitorsScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  StackActions: { push: (name: string, params: unknown) => ({ type: 'PUSH', name, params }) },
}));
jest.mock('../src/hooks/useNow', () => ({
  useNow: () => new Date(2026, 11, 30, 12).getTime(),
}));
let mockIsOffline = false;
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => mockIsOffline }));
jest.mock('../src/hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
let mockView: RecentVisitorsView = { status: 'hidden' };
jest.mock('../src/hooks/useRecentVisitors', () => ({
  useRecentVisitors: () => mockView,
}));

const visitor = (visitorUid: string, name: string, visitedAt: Date) => ({
  visitorUid,
  name,
  visitedAt: visitedAt.getTime(),
});
const FOUR_VISITORS = [
  visitor('bruno', 'Bruno Lima', new Date(2026, 11, 30, 8, 15)),
  visitor('carla', 'Carla Dias', new Date(2026, 11, 29, 19, 2)),
  visitor('diego', 'Diego Rocha', new Date(2026, 11, 24, 14, 40)),
  visitor('elisa', 'Elisa Martins', new Date(2026, 11, 20, 9, 12)),
];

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
      textsOf(node).join('').includes(text),
  ) as any[])[0];

const offlineBannerIsShown = () =>
  (root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityElementsHidden !== undefined &&
      textsOf(node).join('').includes('Sem conexão. Tentando reconectar'),
  ) as any[])[0]?.props.accessibilityElementsHidden === false;

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockView = { status: 'hidden' };

  mockIsOffline = false;
});

afterEach(() => {
  act(() => root.unmount());
});

describe('VisitorsCard', () => {
  const renderCard = async () => {
    await act(async () => {
      root.render(<VisitorsCard />);
    });
  };

  it('should not appear when I do not share my visits', async () => {
    await renderCard();
    expect(shownTexts()).toBe('');
  });

  it('should show "Nenhuma visita recente." when nobody visited', async () => {
    mockView = { status: 'ready', visitors: [] };
    await renderCard();
    expect(shownTexts()).toContain('Visitantes recentes');
    expect(shownTexts()).toContain('Nenhuma visita recente.');
    expect(shownTexts()).not.toContain('Ver todos');
  });

  it('should show the 3 most recent visits with the date and open the full list', async () => {
    mockView = { status: 'ready', visitors: FOUR_VISITORS };
    await renderCard();
    expect(shownTexts()).toContain('Bruno Lima');
    expect(shownTexts()).toContain('Hoje, 08:15');
    expect(shownTexts()).toContain('Diego Rocha');
    expect(shownTexts()).not.toContain('Elisa Martins');

    act(() => buttonWithText('Ver todos').props.onClick());
    expect(mockNavigate).toHaveBeenCalledWith('Visitors');
  });

  it('should show the error with "Tentar de novo"', async () => {
    const retry = jest.fn();
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry };
    await renderCard();
    act(() => buttonWithText('Tentar de novo').props.onClick());
    expect(retry).toHaveBeenCalled();
  });
});

describe('VisitorsScreen', () => {
  const dispatch = jest.fn();
  const renderScreen = async () => {
    await act(async () => {
      root.render(
        <VisitorsScreen
          navigation={{ dispatch } as any}
          route={{ key: 'Visitors', name: 'Visitors' } as any}
        />,
      );
    });
  };

  it('should show the "Sem conexão" banner above the list when offline (R-SOC-2)', async () => {
    mockIsOffline = true;
    mockView = { status: 'ready', visitors: FOUR_VISITORS };
    await renderScreen();
    expect(offlineBannerIsShown()).toBe(true);
    expect(shownTexts()).toContain('Elisa Martins');
  });

  it('should keep the "Sem conexão" banner hidden when online', async () => {
    mockView = { status: 'ready', visitors: FOUR_VISITORS };
    await renderScreen();
    expect(offlineBannerIsShown()).toBe(false);
  });

  it('should list the visits with date and time and the 20 / 30 days footer', async () => {
    mockView = { status: 'ready', visitors: FOUR_VISITORS };
    await renderScreen();
    expect(shownTexts()).toContain('Elisa Martins');
    expect(shownTexts()).toContain('Ontem, 19:02');
    expect(shownTexts()).toContain('24 de dez., 14:40');
    expect(shownTexts()).toContain('Mostramos até 20 visitas dos últimos 30 dias.');
  });

  it('should open the visitor’s profile on tap', async () => {
    mockView = { status: 'ready', visitors: FOUR_VISITORS };
    await renderScreen();
    act(() => buttonWithText('Carla Dias').props.onClick());
    expect(dispatch).toHaveBeenCalledWith({
      type: 'PUSH',
      name: 'ContactProfile',
      params: { contactId: 'carla', name: 'Carla Dias' },
    });
  });

  it('should show the empty state when nobody visited', async () => {
    mockView = { status: 'ready', visitors: [] };
    await renderScreen();
    expect(shownTexts()).toContain('Nenhuma visita recente.');
  });

  it('should show the empty state when sharing was turned off with the screen open', async () => {
    mockView = { status: 'hidden' };
    await renderScreen();
    expect(shownTexts()).toContain('Nenhuma visita recente.');
  });

  it('should show the error with a retry', async () => {
    mockView = { status: 'error', message: 'Sem conexão com a internet.', retry: jest.fn() };
    await renderScreen();
    expect(shownTexts()).toContain('Não foi possível carregar as visitas');
  });
});
