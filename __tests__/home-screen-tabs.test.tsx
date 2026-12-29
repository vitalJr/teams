// Abas da Home (STEP-SOC-11, FR-SOC-018, BR-SOC-017, design social §3 e SOC-11):
// 4 abas com Novidades primeiro e tela inicial, badge dos depoimentos
// pendentes e o cabeçalho com "Nova postagem", "Meu perfil" e o ícone de
// conversas com o número de conversas com não lidas (BR-UNR-003).
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { HomeScreen } from '../src/screens/home/HomeScreen';

const mockScreens: { name: string; options: any }[] = [];
let mockNavigatorProps: Record<string, unknown> = {};
jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({
    Navigator: ({ children, ...props }: { children: React.ReactNode }) => {
      mockNavigatorProps = props;
      return children;
    },
    Screen: (props: { name: string; options: any }) => {
      mockScreens.push({ name: props.name, options: props.options });
      return null;
    },
  }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../src/screens/home/AccountTab', () => ({ AccountTab: () => null }));
jest.mock('../src/screens/home/ContactsTab', () => ({ ContactsTab: () => null }));
jest.mock('../src/screens/home/FeedTab', () => ({ FeedTab: () => null }));
jest.mock('../src/screens/home/RequestsTab', () => ({ RequestsTab: () => null }));
jest.mock('../src/components/home/EmailVerificationNotice', () => ({
  EmailVerificationNotice: 'EmailVerificationNotice',
}));
let mockIsOffline = false;
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => mockIsOffline }));
jest.mock('../src/hooks/useContactRequests', () => ({ usePendingRequestsCount: () => 0 }));
let mockUnread = 0;
jest.mock('../src/hooks/useConversations', () => ({ useUnreadConversationsCount: () => mockUnread }));
jest.mock('../src/hooks/useEmailVerification', () => ({ useEmailVerificationChecks: () => undefined }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({ status: 'ready', data: { name: 'Paula' } }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({ usePublicProfiles: () => new Map() }));
let mockPending = 0;
jest.mock('../src/hooks/useTestimonials', () => ({ usePendingTestimonialCount: () => mockPending }));

let root: Root;
const navigate = jest.fn();

async function renderHome() {
  mockScreens.length = 0;
  await act(async () => {
    root.render(<HomeScreen {...({ navigation: { navigate }, route: { key: 'H', name: 'Home' } } as any)} />);
  });
}
const optionsOf = (name: string) => mockScreens.find(screen => screen.name === name)?.options;
const feedOptions = () => optionsOf('Feed');

async function renderHeaderOf(name: string) {
  const headerRoot = createRoot();
  await act(async () => {
    headerRoot.render(<>{optionsOf(name).header()}</>);
  });
  return headerRoot;
}
const renderFeedHeader = () => renderHeaderOf('Feed');
const pressable = (headerRoot: Root, label: string) =>
  (headerRoot.container.queryAll(
    (node: any) =>
      node.props?.accessibilityLabel === label && typeof node.props?.onClick === 'function',
  ) as any[])[0];

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockPending = 0;
  mockUnread = 0;
  mockIsOffline = false;
});

afterEach(() => {
  act(() => root.unmount());
});

it('should show 4 tabs with Novidades first, without Conversas', async () => {
  await renderHome();

  expect(mockScreens.map(screen => screen.name)).toEqual(['Feed', 'Contacts', 'Requests', 'Account']);
  expect(feedOptions().title).toBe('Novidades');
});

it('should open on Novidades as the initial screen', async () => {
  await renderHome();

  expect(mockNavigatorProps.initialRouteName).toBe('Feed');
});

it('should send the Android back from the other tabs to Novidades, the first tab (S-SOC-15)', async () => {
  // Com "firstRoute", o voltar na 1ª aba não é tratado pela navegação: o app
  // vai para o segundo plano.
  await renderHome();

  expect(mockNavigatorProps.backBehavior).toBe('firstRoute');
});

it('should read the pending testimonials on the Novidades tab', async () => {
  mockPending = 2;
  await renderHome();

  expect(feedOptions().tabBarAccessibilityLabel).toBe('Novidades, 2 depoimentos pendentes');
});

it('should show the unread number on no tab (BR-SOC-017 c)', async () => {
  mockUnread = 3;
  await renderHome();

  for (const screen of mockScreens) {
    expect(screen.options.tabBarAccessibilityLabel ?? '').not.toContain('não lida');
  }
});

it('should open the conversation list from the conversations icon', async () => {
  mockUnread = 3;
  await renderHome();
  const headerRoot = await renderFeedHeader();

  await act(async () => pressable(headerRoot, 'Conversas, 3 não lidas').props.onClick());

  expect(navigate).toHaveBeenCalledWith('Conversations');
  act(() => headerRoot.unmount());
});

it('should keep the conversations icon in the Novidades header when offline (S-SOC-18)', async () => {
  mockIsOffline = true;
  await renderHome();
  const headerRoot = await renderFeedHeader();

  expect(pressable(headerRoot, 'Conversas')).toBeDefined();
  act(() => headerRoot.unmount());
});

it.each(['Contacts', 'Requests', 'Account'])('should not show the conversations icon on %s', async name => {
  await renderHome();
  const headerRoot = await renderHeaderOf(name);

  expect(pressable(headerRoot, 'Conversas')).toBeUndefined();
  act(() => headerRoot.unmount());
});

it.each([
  ['Feed', true],
  ['Account', true],
  ['Contacts', false],
  ['Requests', false],
])('should show the "Confirme seu e-mail" notice on %s: %s (S-SOC-17)', async (name, isShown) => {
  await renderHome();
  const headerRoot = await renderHeaderOf(name as string);

  expect(headerRoot.container.queryAll((node: any) => node.type === 'EmailVerificationNotice')).toHaveLength(
    isShown ? 1 : 0,
  );
  act(() => headerRoot.unmount());
});

it('should open the new post and my profile from the Novidades header', async () => {
  mockPending = 1;
  await renderHome();
  const headerRoot = await renderFeedHeader();

  await act(async () => pressable(headerRoot, 'Nova postagem').props.onClick());
  await act(async () => pressable(headerRoot, 'Meu perfil, 1 depoimento pendente').props.onClick());

  expect(navigate).toHaveBeenNthCalledWith(1, 'NewPost');
  expect(navigate).toHaveBeenNthCalledWith(2, 'MyProfile');
  act(() => headerRoot.unmount());
});
