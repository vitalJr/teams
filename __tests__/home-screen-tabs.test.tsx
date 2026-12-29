// Abas da Home com Novidades (STEP-SOC-04, FR-SOC-016, design social §3):
// 5 abas com Conversas primeiro e Novidades em 2º, badge dos depoimentos
// pendentes e o cabeçalho com "Nova postagem" e "Meu perfil".
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { HomeScreen } from '../src/screens/home/HomeScreen';

const mockScreens: { name: string; options: any }[] = [];
jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => children,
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
jest.mock('../src/screens/home/ConversationsTab', () => ({ ConversationsTab: () => null }));
jest.mock('../src/screens/home/FeedTab', () => ({ FeedTab: () => null }));
jest.mock('../src/screens/home/RequestsTab', () => ({ RequestsTab: () => null }));
jest.mock('../src/components/home/EmailVerificationNotice', () => ({ EmailVerificationNotice: () => null }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useContactRequests', () => ({ usePendingRequestsCount: () => 0 }));
jest.mock('../src/hooks/useConversations', () => ({ useUnreadConversationsCount: () => 4 }));
jest.mock('../src/hooks/useEmailVerification', () => ({ useEmailVerificationChecks: () => undefined }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useMyProfile', () => ({
  useMyProfile: () => ({ status: 'ready', data: { name: 'Paula' } }),
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({ usePublicProfiles: () => new Map() }));
let mockPending = 0;
jest.mock('../src/hooks/useTestimonials', () => ({ usePendingTestimonialCount: () => mockPending }));
jest.mock('../src/hooks/useNewConversationMenu', () => ({
  NEW_CONVERSATION_HINT: 'hint',
  NEW_CONVERSATION_LABEL: 'Nova conversa',
  useNewConversationMenu: () => ({ open: jest.fn(), sheet: { isVisible: false, items: [], onClose: jest.fn() } }),
}));

let root: Root;
const navigate = jest.fn();

async function renderHome() {
  mockScreens.length = 0;
  await act(async () => {
    root.render(<HomeScreen {...({ navigation: { navigate }, route: { key: 'H', name: 'Home' } } as any)} />);
  });
}
const feedOptions = () => mockScreens.find(screen => screen.name === 'Feed')?.options;

async function renderFeedHeader() {
  const headerRoot = createRoot();
  await act(async () => {
    headerRoot.render(<>{feedOptions().header()}</>);
  });
  return headerRoot;
}
const pressable = (headerRoot: Root, label: string) =>
  (headerRoot.container.queryAll(
    (node: any) =>
      node.props?.accessibilityLabel === label && typeof node.props?.onClick === 'function',
  ) as any[])[0];

beforeEach(() => {
  root = createRoot();
  jest.clearAllMocks();
  mockPending = 0;
});

afterEach(() => {
  act(() => root.unmount());
});

it('should show 5 tabs with Conversas first and Novidades second', async () => {
  await renderHome();

  expect(mockScreens.map(screen => screen.name)).toEqual([
    'Conversations',
    'Feed',
    'Contacts',
    'Requests',
    'Account',
  ]);
  expect(feedOptions().title).toBe('Novidades');
});

it('should read the pending testimonials on the Novidades tab', async () => {
  mockPending = 2;
  await renderHome();

  expect(feedOptions().tabBarAccessibilityLabel).toBe('Novidades, 2 depoimentos pendentes');
});

it('should keep the unread badge on Conversas', async () => {
  await renderHome();

  expect(mockScreens[0]?.options.tabBarAccessibilityLabel).toContain('4');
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
