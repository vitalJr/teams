// Regressão do Novo grupo (bug do teste manual de 2026-12-26, iOS): depois de
// "Criar grupo" a tela não abria o chat e, ao voltar, o app travava com
// "Maximum call stack size exceeded". Causa: `useNewGroupDraft` barrava a troca
// dos passos pelo chat (bloqueio ainda ligado) e despachava `setParams` dentro
// do `beforeRemove`, o que entra em laço no React Navigation.
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { act } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createRoot, type Root } from 'test-renderer';

const mockTree: Record<string, any> = {
  chats: { G1234567890123456789: { name: 'Projeto', createdAt: 1000, createdBy: 'ana' } },
  chatMembers: {
    G1234567890123456789: {
      ana: { role: 'admin', joinedAt: 1000, name: 'Ana' },
      bia: { role: 'member', joinedAt: 1000, name: 'Bia' },
      caio: { role: 'member', joinedAt: 1000, name: 'Caio' },
    },
  },
  messages: {
    G1234567890123456789: {
      m0: { senderUid: 'ana', type: 'system', event: 'groupCreated', createdAt: 1000 },
    },
  },
  conversations: {
    ana: {
      G1234567890123456789: {
        lastMessageId: 'm0', lastMessage: '', lastMessageType: 'system',
        lastSenderUid: 'ana', updatedAt: 1000, unreadCount: 0, name: 'Projeto',
      },
    },
  },
  publicProfiles: { ana: { name: 'Ana', updatedAt: 1 }, bia: { name: 'Bia', updatedAt: 1 }, caio: { name: 'Caio', updatedAt: 1 } },
  contacts: { ana: { bia: { name: 'Bia', email: 'b@x.com', createdAt: 1 }, caio: { name: 'Caio', email: 'c@x.com', createdAt: 1 } } },
  '.info': { connected: true, serverTimeOffset: 0 },
};

function mockValueAt(path: string): any {
  return path.split('/').filter(Boolean).reduce((node: any, part: string) => (node == null ? null : node[part] ?? null), mockTree);
}
function mockSnapshotOf(path: string): any {
  const value = mockValueAt(path);
  const key = path.split('/').filter(Boolean).pop() ?? null;
  return {
    key,
    val: () => value,
    exists: () => value !== null,
    size: value && typeof value === 'object' ? Object.keys(value).length : 0,
    forEach: (visit: any) => {
      if (value && typeof value === 'object') {
        for (const childKey of Object.keys(value)) {
          if (visit(mockSnapshotOf(`${path}/${childKey}`))) return true;
        }
      }
      return false;
    },
    ref: { toString: () => path, key },
  };
}

jest.mock('firebase/database', () => {
  let counter = 0;
  const pathOf = (target: any) => (typeof target === 'string' ? target : target?.path ?? '');
  return {
    getDatabase: () => ({}),
    connectDatabaseEmulator: () => undefined,
    ref: (_db: unknown, path = '') => ({ path, toString: () => path }),
    child: (parent: any, path: string) => ({ path: `${parent.path}/${path}` }),
    query: (target: any) => ({ path: pathOf(target) }),
    orderByChild: () => ({}), limitToLast: () => ({}), limitToFirst: () => ({}),
    startAt: () => ({}), endAt: () => ({}), equalTo: () => ({}), orderByKey: () => ({}),
    onValue: (target: any, onData: any) => {
      onData(mockSnapshotOf(pathOf(target)));
      return () => undefined;
    },
    get: async (target: any) => mockSnapshotOf(pathOf(target)),
    set: async () => undefined,
    update: async () => undefined,
    remove: async () => undefined,
    push: (target: any) => { counter += 1; return { key: `k${counter}`, path: `${pathOf(target)}/k${counter}` }; },
    serverTimestamp: () => ({ '.sv': 'timestamp' }),
    increment: (delta: number) => ({ increment: delta }),
    onDisconnect: () => ({ remove: async () => undefined, set: async () => undefined, cancel: async () => undefined, update: async () => undefined }),
    goOffline: () => undefined, goOnline: () => undefined,
  };
});
jest.mock('firebase/auth', () => ({}));
jest.mock('../src/modules/auth/auth.service', () => ({
  getMyProfile: jest.fn(),
  retryIfMyNameWasStale: jest.fn(),
  // Usado pelo ponto único de contas excluídas (STEP-DEL-01).
  subscribeAuthState: () => () => undefined,
  requireUser: () => ({ uid: 'ana' }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../src/config/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'ana' } } }));
jest.mock('../src/hooks/useAuth', () => ({
  useCurrentUser: () => ({ uid: 'ana', email: 'ana@x.com', emailVerified: true }),
  useAuthState: () => ({ uid: 'ana', email: 'ana@x.com', emailVerified: true }),
  AuthProvider: ({ children }: any) => children,
}));



const { SnackbarProvider, InAppNoticeProvider } = require('../src/components/ui');
const { NewGroupScreen } = require('../src/screens/groups/NewGroupScreen');
const {
  NewGroupNameScreen,
} = require('../src/screens/groups/NewGroupNameScreen');
const groupService = require('../src/modules/groups/group.service');

const GROUP_ID = 'G1234567890123456789';
const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef<any>();
const EmptyScreen = () => null;
const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const routeNames = () =>
  navigationRef.getRootState()?.routes.map((route: any) => route.name);

async function openStepTwo(
  { fromConversations = false }: { fromConversations?: boolean } = {},
): Promise<Root> {
  const root = createRoot();
  await act(async () => {
    root.render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <SnackbarProvider>
          <InAppNoticeProvider>
            <NavigationContainer ref={navigationRef}>
              <Stack.Navigator>
                <Stack.Screen name="Home" component={EmptyScreen} />
                <Stack.Screen name="Conversations" component={EmptyScreen} />
                <Stack.Screen name="NewGroup" component={NewGroupScreen} />
                <Stack.Screen
                  name="NewGroupName"
                  component={NewGroupNameScreen}
                />
                <Stack.Screen name="GroupChat" component={EmptyScreen} />
              </Stack.Navigator>
            </NavigationContainer>
          </InAppNoticeProvider>
        </SnackbarProvider>
      </SafeAreaProvider>,
    );
  });
  if (fromConversations) {
    await act(async () => navigationRef.navigate('Conversations'));
  }
  await act(async () => navigationRef.navigate('NewGroup'));
  await act(async () =>
    navigationRef.navigate('NewGroupName', {
      members: [
        { uid: 'bia', name: 'Bia' },
        { uid: 'caio', name: 'Caio' },
      ],
    }),
  );
  return root;
}

const nameField = (root: Root) =>
  root.container
    .queryAll((node: any) => node.type === 'TextInput')
    .slice(-1)[0] as any;

beforeEach(() => {
  jest.spyOn(groupService, 'newGroupId').mockReturnValue(GROUP_ID);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

it('should open the group chat when the creation takes a while to confirm', async () => {
  // Uma gravação que demora (como no aparelho): o bloqueio de voltar já está ligado.
  jest
    .spyOn(groupService, 'createGroup')
    .mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 50)),
    );
  const root = await openStepTwo();
  await act(async () => nameField(root).props.onChangeText('Projeto'));
  // Fora do `act`: o React agenda os renders como no aparelho.
  const actEnvironment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
  nameField(root).props.onSubmitEditing();
  await new Promise(resolve => setTimeout(resolve, 100));
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
  await act(async () => undefined);
  expect(routeNames()).toEqual(['Home', 'GroupChat']);
});

it('should go back to step 1 keeping the typed name, without a navigation loop', async () => {
  const root = await openStepTwo();
  await act(async () => nameField(root).props.onChangeText('Projeto'));
  await act(async () => navigationRef.goBack());
  expect(routeNames()).toEqual(['Home', 'NewGroup']);
  const firstStep = navigationRef.getRootState()?.routes[1] as any;
  expect(firstStep.params).toEqual({ draftName: 'Projeto', groupId: GROUP_ID });
});

it('should go back to the conversation list from a group created there (STEP-SOC-11)', async () => {
  jest.spyOn(groupService, 'createGroup').mockResolvedValue(undefined);
  const root = await openStepTwo({ fromConversations: true });
  await act(async () => nameField(root).props.onChangeText('Projeto'));
  await act(async () => nameField(root).props.onSubmitEditing());
  await act(async () => new Promise(resolve => setTimeout(resolve, 50)));

  expect(routeNames()).toEqual(['Home', 'Conversations', 'GroupChat']);
});
