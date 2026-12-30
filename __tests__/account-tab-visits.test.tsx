// Conta → Privacidade com "Compartilhar minhas visitas" (STEP-SOC-08,
// FR-SOC-014, design social SOC-08): antes de "Usuários bloqueados",
// desligada por padrão, com a nota dos 30 dias no rodapé.
import React, { act } from 'react';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { AccountTab } from '../src/screens/home/AccountTab';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/components/account/AccountProfile', () => ({ AccountProfile: () => null }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useBlockedUsers', () => ({
  useBlockedUsers: () => ({ status: 'ready', data: [] }),
}));
jest.mock('../src/hooks/useMyProfile', () => ({ useMyProfile: () => ({ status: 'loading' }) }));
jest.mock('../src/hooks/usePublicProfiles', () => ({ usePublicProfiles: () => new Map() }));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => jest.fn() }));
jest.mock('../src/modules/auth/auth.service', () => ({ signOut: jest.fn() }));
const mockPrivacyRetry = jest.fn();
let mockPrivacyStatus = 'ready';
jest.mock('../src/hooks/usePrivacySwitches', () => ({
  usePrivacySwitches: () => ({
    status: mockPrivacyStatus,
    retry: mockPrivacyRetry,
    presence: { value: true, isDisabled: false, onValueChange: jest.fn() },
    readReceipts: { value: true, isDisabled: false, onValueChange: jest.fn() },
  }),
}));
const mockVisitsChange = jest.fn();
const mockVisitsRetry = jest.fn();
let mockVisitSharing: Record<string, unknown> = {};
jest.mock('../src/hooks/useVisitSharingSwitch', () => ({
  useVisitSharingSwitch: () => mockVisitSharing,
}));

let root: Root;
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const visitsRow = () =>
  (root.container.queryAll(
    (node: any) =>
      node.props?.accessibilityRole === 'switch' &&
      node.props?.accessibilityLabel === 'Compartilhar minhas visitas' &&
      typeof node.props?.onClick === 'function',
  ) as any[])[0];

async function renderTab() {
  await act(async () => {
    root.render(
      <AccountTab
        navigation={{ navigate: jest.fn(), setParams: jest.fn() } as any}
        route={{ key: 'Account', name: 'Account' } as any}
      />,
    );
  });
}

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockPrivacyStatus = 'ready';
  mockVisitSharing = {
    status: 'ready',
    retry: mockVisitsRetry,
    value: false,
    isDisabled: false,
    onValueChange: mockVisitsChange,
  };
});

afterEach(() => {
  act(() => root.unmount());
});

it('should show the switch off, before "Usuários bloqueados"', async () => {
  await renderTab();
  const texts = shownTexts();
  expect(texts.indexOf('Compartilhar minhas visitas')).toBeLessThan(texts.indexOf('Usuários bloqueados'));
  expect(visitsRow().props.accessibilityState).toEqual({ checked: false, disabled: false });
});

it('should add the 30 days note to the Privacy footer', async () => {
  await renderTab();
  expect(shownTexts()).toContain(
    'Se você desligar, também não verá essas informações dos seus contatos. As visitas ficam guardadas por 30 dias.',
  );
});

it('should ask to turn sharing on when the row is tapped', async () => {
  await renderTab();
  act(() => visitsRow().props.onClick());
  expect(mockVisitsChange).toHaveBeenCalledWith(true);
});

it('should show the reading error and retry the visit setting', async () => {
  mockVisitSharing = { ...mockVisitSharing, status: 'error' };
  await renderTab();
  expect(shownTexts()).toContain('Não foi possível carregar suas preferências.');
  const retryButton = (root.container.queryAll(
    (node: any) => typeof node.props?.onClick === 'function' && textsOf(node).join('') === 'Tentar de novo',
  ) as any[])[0];
  act(() => retryButton.props.onClick());
  expect(mockVisitsRetry).toHaveBeenCalled();
  expect(mockPrivacyRetry).not.toHaveBeenCalled();
});
