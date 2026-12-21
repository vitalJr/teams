import { AppState } from 'react-native';
import {
  endPresenceBeforeSignOut,
  goOffline,
  goOnline,
  newConnectionId,
  savePrivacySettings,
  startPresence,
  subscribePresence,
  subscribePrivacySettings,
} from '../src/modules/presence/presence.service';
import { signOut } from '../src/modules/auth/auth.service';

type Listener = (snapshot: { val: () => unknown }) => void;

// Ordem de todas as chamadas ao Firebase, para conferir W26, W26b e o signOut.
const mockCalls: string[] = [];
const mockListeners = new Map<string, Listener>();
const mockUnsubscribes = new Map<string, jest.Mock>();
const mockSet = jest.fn(async (path: string, value: unknown): Promise<void> => {
  mockCalls.push(`set ${path} ${JSON.stringify(value)}`);
});

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  push: (path: string) => ({ key: `${path.split('/')[1]}-key` }),
  serverTimestamp: () => 'TS',
  set: (path: string, value: unknown) => mockSet(path, value),
  update: async (path: string, value: unknown) => {
    mockCalls.push(`update '${path}' ${JSON.stringify(value)}`);
  },
  onDisconnect: (path: string) => ({
    update: async (value: unknown) => {
      mockCalls.push(`onDisconnect.update ${path} ${JSON.stringify(value)}`);
    },
    cancel: async () => {
      mockCalls.push(`onDisconnect.cancel ${path}`);
    },
  }),
  onValue: (path: string, listener: Listener) => {
    mockListeners.set(path, listener);
    const unsubscribe = jest.fn();
    mockUnsubscribes.set(path, unsubscribe);
    return unsubscribe;
  },
}));
const mockFirebaseSignOut = jest.fn(async () => {
  mockCalls.push('auth.signOut');
});
jest.mock('firebase/auth', () => ({
  signOut: () => mockFirebaseSignOut(),
}));
jest.mock('../src/config/firebase', () => ({ db: {}, auth: {} }));

const emit = (path: string, value: unknown) =>
  mockListeners.get(path)?.({ val: () => value });
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(async () => {
  await endPresenceBeforeSignOut();
  mockCalls.length = 0;
  mockListeners.clear();
  mockUnsubscribes.clear();
  mockSet.mockClear();
});

describe('goOnline (W26)', () => {
  it('should register onDisconnect before writing the connection', async () => {
    await goOnline('ana', 'c1');

    expect(mockCalls).toEqual([
      'onDisconnect.update presence/ana {"connections/c1":null,"lastSeenAt":"TS"}',
      'set presence/ana/connections/c1 true',
    ]);
  });

  it('should not write the connection when it is no longer wanted', async () => {
    await goOnline('ana', 'c1', () => false);

    expect(mockCalls).toEqual([
      'onDisconnect.update presence/ana {"connections/c1":null,"lastSeenAt":"TS"}',
    ]);
  });
});

describe('goOffline (W26b)', () => {
  it('should remove the connection with the server time and then cancel onDisconnect', async () => {
    await goOffline('ana', 'c1');

    expect(mockCalls).toEqual([
      `update '' {"presence/ana/connections/c1":null,"presence/ana/lastSeenAt":"TS"}`,
      'onDisconnect.cancel presence/ana',
    ]);
  });
});

describe('newConnectionId', () => {
  it('should create the key under my connections without writing', () => {
    expect(newConnectionId('ana')).toBe('ana-key');
    expect(mockCalls).toEqual([]);
  });
});

describe('startPresence and sign out', () => {
  it('should go online when connected in the foreground', async () => {
    startPresence('ana');
    emit('.info/connected', true);
    await flush();

    expect(mockCalls).toEqual([
      'onDisconnect.update presence/ana {"connections/ana-key":null,"lastSeenAt":"TS"}',
      'set presence/ana/connections/ana-key true',
    ]);
  });

  it('should write offline before signing out (BR-ACS-005)', async () => {
    startPresence('ana');
    emit('.info/connected', true);
    await flush();
    mockCalls.length = 0;

    await signOut();

    expect(mockCalls).toEqual([
      `update '' {"presence/ana/connections/ana-key":null,"presence/ana/lastSeenAt":"TS"}`,
      'onDisconnect.cancel presence/ana',
      'auth.signOut',
    ]);
  });

  it('should sign out without writing when offline', async () => {
    startPresence('ana');
    emit('.info/connected', true);
    await flush();
    emit('.info/connected', false);
    mockCalls.length = 0;

    await signOut();

    expect(mockCalls).toEqual(['auth.signOut']);
  });

  it('should close the connection listener when stopped', () => {
    const stop = startPresence('ana');

    stop();

    expect(mockUnsubscribes.get('.info/connected')).toHaveBeenCalledTimes(1);
  });

  it('should write offline when the session ends without sign out', async () => {
    const stop = startPresence('ana');
    emit('.info/connected', true);
    await flush();
    mockCalls.length = 0;

    stop(); // ex.: o perfil deixou de ser válido
    await flush();

    expect(mockCalls).toEqual([
      `update '' {"presence/ana/connections/ana-key":null,"presence/ana/lastSeenAt":"TS"}`,
      'onDisconnect.cancel presence/ana',
    ]);
  });

  it('should turn presence back on when the sign out fails', async () => {
    const stop = startPresence('ana');
    emit('.info/connected', true);
    await flush();
    mockFirebaseSignOut.mockRejectedValueOnce(new Error('auth/network'));

    await expect(signOut()).rejects.toThrow('auth/network');
    mockCalls.length = 0;
    emit('.info/connected', true);
    await flush();

    expect(mockCalls).toEqual([
      'onDisconnect.update presence/ana {"connections/ana-key":null,"lastSeenAt":"TS"}',
      'set presence/ana/connections/ana-key true',
    ]);
    // O watcher ainda desliga a sessão retomada.
    mockCalls.length = 0;
    stop();
    await flush();
    expect(mockCalls).toEqual([
      `update '' {"presence/ana/connections/ana-key":null,"presence/ana/lastSeenAt":"TS"}`,
      'onDisconnect.cancel presence/ana',
    ]);
  });

  it('should go offline when the app goes to the background', async () => {
    const appStateListeners: ((state: string) => void)[] = [];
    const addListener = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        appStateListeners.push(listener as (state: string) => void);
        return { remove: jest.fn() } as never;
      });
    try {
      startPresence('ana');
      emit('.info/connected', true);
      await flush();
      mockCalls.length = 0;

      appStateListeners.forEach(listener => listener('inactive'));
      await flush();
      expect(mockCalls).toEqual([]);

      appStateListeners.forEach(listener => listener('background'));
      await flush();
      expect(mockCalls).toEqual([
        `update '' {"presence/ana/connections/ana-key":null,"presence/ana/lastSeenAt":"TS"}`,
        'onDisconnect.cancel presence/ana',
      ]);
    } finally {
      addListener.mockRestore();
    }
  });
});

describe('subscribePrivacySettings', () => {
  it('should deliver missing settings as everything on', () => {
    const onData = jest.fn();
    subscribePrivacySettings('bia', onData, jest.fn());

    emit('privacySettings/bia', null);

    expect(onData).toHaveBeenCalledWith({
      showPresence: true,
      showReadReceipts: true,
      updatedAt: null,
    });
  });

  it('should return the function that closes the listener', () => {
    const unsubscribe = subscribePrivacySettings('bia', jest.fn(), jest.fn());

    expect(unsubscribe).toBe(mockUnsubscribes.get('privacySettings/bia'));
  });
});

describe('subscribePresence', () => {
  it('should deliver the parsed presence of the contact', () => {
    const onData = jest.fn();
    subscribePresence('bia', onData, jest.fn());

    emit('presence/bia', { connections: { x: true }, lastSeenAt: 3 });

    expect(onData).toHaveBeenCalledWith({ isOnline: true, lastSeenAt: 3 });
  });

  it('should return the function that closes the listener', () => {
    const unsubscribe = subscribePresence('bia', jest.fn(), jest.fn());

    expect(unsubscribe).toBe(mockUnsubscribes.get('presence/bia'));
  });
});

describe('savePrivacySettings (W28)', () => {
  it('should write the whole node with the server time', async () => {
    await savePrivacySettings('ana', {
      showPresence: false,
      showReadReceipts: true,
    });

    expect(mockCalls).toEqual([
      'set privacySettings/ana {"showPresence":false,"showReadReceipts":true,"updatedAt":"TS"}',
    ]);
  });
});
