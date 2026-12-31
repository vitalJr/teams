// Conversas como tela empilhada e caminhos até o chat (STEP-SOC-11,
// FR-SOC-018, BR-SOC-017, S-SOC-16): "Voltar" leva a Novidades, o chat aberto
// da lista volta à lista, "Nova conversa" fica no cabeçalho e a faixa de aviso
// abre o chat direto, voltando à tela de origem.
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { act } from 'react';
import { Pressable, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createRoot, type Root, type TestInstance } from 'test-renderer';
import { navigationRef } from '../src/navigation/navigationRef';
import { openNoticeTarget } from '../src/navigation/InAppNoticeWatcher';
import {
  ConversationsScreen,
  conversationsScreenOptions,
} from '../src/screens/chat/ConversationsScreen';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/hooks/useInAppNotices', () => ({ useInAppNotices: () => undefined }));
jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'ana' }) }));
jest.mock('../src/hooks/useConnection', () => ({ useIsOffline: () => false }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => 1000 }));
jest.mock('../src/hooks/useLoadedMessages', () => ({
  useLoadedMessages: () => ({ hasMatch: () => false }),
}));
jest.mock('../src/hooks/useConversationMenu', () => ({
  useConversationMenu: () => ({
    open: jest.fn(),
    actionsFor: () => [],
    sheet: { isVisible: false, items: [], onClose: jest.fn() },
  }),
}));
jest.mock('../src/hooks/useConversationLists', () => ({
  useConversationLists: () => ({
    main: {
      status: 'ready',
      // Por última mensagem: Bruno, depois Carla (fixada, BR-PIN-004).
      data: [
        { kind: 'direct', id: 'ana_bruno', peerUid: 'bruno', name: 'Bruno', updatedAt: 2 },
        { kind: 'direct', id: 'ana_carla', peerUid: 'carla', name: 'Carla', updatedAt: 1, isPinned: true },
      ],
    },
    archived: { status: 'ready', data: [] },
    pinnedIds: ['ana_carla'],
  }),
}));
jest.mock('../src/components/chat/ListedConversationItem', () => {
  const { Pressable: MockPressable, Text: MockText } = require('react-native');
  return {
    ListedConversationItem: ({ conversation, onPress }: any) => (
      <MockPressable accessibilityRole="button" accessibilityLabel={conversation.name} onPress={onPress}>
        <MockText>{conversation.name}</MockText>
      </MockPressable>
    ),
  };
});

const Stack = createNativeStackNavigator<any>();
const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
// Novidades (a Home) com o ícone de conversas.
function HomeStub({ navigation }: any) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Conversas" onPress={() => navigation.navigate('Conversations')}>
      <Text>Novidades</Text>
    </Pressable>
  );
}
const EmptyScreen = () => null;

let root: Root;
const routeNames = () => navigationRef.getRootState()?.routes.map((route: any) => route.name);
function textsOf(node: TestInstance | string): string[] {
  if (typeof node === 'string') return [node];
  return node.children.flatMap(child => textsOf(child as TestInstance | string));
}
const shownTexts = () => textsOf(root.container as unknown as TestInstance).join('|');
const buttonLabeled = (label: string) =>
  (root.container.queryAll(
    (node: any) => node.props?.accessibilityLabel === label && typeof node.props?.onClick === 'function',
  ) as any[]).slice(-1)[0];

async function renderApp() {
  await act(async () => {
    root.render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <NavigationContainer ref={navigationRef}>
          <Stack.Navigator>
            <Stack.Screen name="Home" component={HomeStub} options={{ headerShown: false }} />
            <Stack.Screen name="Conversations" component={ConversationsScreen as any} options={conversationsScreenOptions} />
            <Stack.Screen name="Chat" component={EmptyScreen} />
            <Stack.Screen name="MyProfile" component={EmptyScreen} />
            <Stack.Screen name="NewGroup" component={EmptyScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>,
    );
  });
}

async function openConversationList() {
  await act(async () => buttonLabeled('Conversas').props.onClick());
}

beforeEach(async () => {
  root = createRoot();
  await renderApp();
});

afterEach(() => {
  act(() => root.unmount());
});

it('should open the conversation list over Novidades from the icon', async () => {
  await openConversationList();

  expect(routeNames()).toEqual(['Home', 'Conversations']);
  expect(shownTexts()).toContain('Bruno');
});

it('should show the pinned conversation on top without a search (FR-PIN-002)', async () => {
  await openConversationList();

  expect(shownTexts().indexOf('Carla')).toBeLessThan(shownTexts().indexOf('Bruno'));
});

it('should use the order of today while searching (BR-PIN-005)', async () => {
  await openConversationList();
  const searchInput = (root.container.queryAll(
    (node: any) => typeof node.props?.onChangeText === 'function',
  ) as any[])[0];

  // "r" está nos dois nomes.
  await act(async () => searchInput.props.onChangeText('r'));

  const bruno = shownTexts().indexOf('Bruno');
  expect(bruno).toBeGreaterThanOrEqual(0);
  expect(bruno).toBeLessThan(shownTexts().indexOf('Carla'));
});

it('should title the stacked list "Conversas" with an arrow-only back on iOS', () => {
  expect(conversationsScreenOptions.title).toBe('Conversas');
  expect(conversationsScreenOptions.headerBackButtonDisplayMode).toBe('minimal');
});

it('should go back to Novidades from the list (button or Android back)', async () => {
  // O voltar do Android e o botão do cabeçalho fazem o mesmo `goBack` da pilha.
  await openConversationList();

  await act(async () => navigationRef.goBack());

  expect(routeNames()).toEqual(['Home']);
});

it('should go back to the list from a chat opened in it', async () => {
  await openConversationList();
  await act(async () => buttonLabeled('Bruno').props.onClick());
  expect(routeNames()).toEqual(['Home', 'Conversations', 'Chat']);

  await act(async () => navigationRef.goBack());

  expect(routeNames()).toEqual(['Home', 'Conversations']);
});

it('should keep "Nova conversa" in the list header, opening "Novo grupo"', async () => {
  await openConversationList();

  await act(async () => buttonLabeled('Nova conversa').props.onClick());
  await act(async () => buttonLabeled('Novo grupo').props.onClick());
  // No iOS a folha roda o item depois de sumir (reserva do `onDismiss`).
  await act(async () => new Promise(resolve => setTimeout(resolve, 600)));

  expect(routeNames()).toEqual(['Home', 'Conversations', 'NewGroup']);
});

it('should open the chat straight from a message notice and go back to where I was (S-SOC-16)', async () => {
  await act(async () => navigationRef.navigate('MyProfile'));

  await act(async () => openNoticeTarget({ kind: 'chat', contactId: 'bruno', name: 'Bruno' }));
  expect(routeNames()).toEqual(['Home', 'MyProfile', 'Chat']);

  await act(async () => navigationRef.goBack());
  expect(routeNames()).toEqual(['Home', 'MyProfile']);
});

it('should open the chat from a notice on Novidades without passing through the list', async () => {
  await act(async () => openNoticeTarget({ kind: 'chat', contactId: 'bruno', name: 'Bruno' }));
  expect(routeNames()).toEqual(['Home', 'Chat']);

  await act(async () => navigationRef.goBack());
  expect(routeNames()).toEqual(['Home']);
});
