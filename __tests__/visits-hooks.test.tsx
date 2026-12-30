// Hooks das visitas (STEP-SOC-08, FR-SOC-014, BR-SOC-010): a chave em
// Privacidade, o registro ao abrir um perfil, a lista com a limpeza tardia
// e a limpeza ao abrir o app (W44–W47).
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useRecentVisitors } from '../src/hooks/useRecentVisitors';
import { useRecordVisit } from '../src/hooks/useRecordVisit';
import { madeVisitsCleanupKey, runVisitCleanup } from '../src/hooks/useVisitCleanup';
import { useVisitSharingSwitch } from '../src/hooks/useVisitSharingSwitch';
import type { Visit } from '../src/lib/visits';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const MOCK_NOW = new Date(2026, 11, 30, 12).getTime();
const NOW = MOCK_NOW;
const DAY = 24 * 3600000;
let mockIsConnected = true;
const mockShowSnackbar = jest.fn();
const mockConfirmAction = jest.fn();
const mockConfirmDestructive = jest.fn();
let mockShareVisits: boolean | null = false;
let mockVisitsListener: ((visits: Visit[]) => void) | null = null;
let mockContacts: { id: string; name: string }[] | null = [];
const mockShare = jest.fn(async (_uid: string) => undefined);
const mockStop = jest.fn(async (_uid: string) => undefined);
const mockRecordVisit = jest.fn();
const mockRemoveVisitors = jest.fn(async (_uid: string, _visitorUids: string[]) => undefined);
const mockRemoveOldVisitors = jest.fn(async (_uid: string, _now: number) => undefined);
const mockRemoveOldMadeVisits = jest.fn(async (_uid: string, _now: number) => undefined);
const mockReadShareVisits = jest.fn(async (_uid: string) => false);
const mockSubscribeVisitors = jest.fn();

jest.mock('../src/hooks/useAuth', () => ({ useCurrentUser: () => ({ uid: 'me' }) }));
jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
  useServerNow: () => () => MOCK_NOW,
}));
jest.mock('../src/hooks/useSnackbar', () => ({ useSnackbar: () => mockShowSnackbar }));
jest.mock('../src/hooks/useNow', () => ({ useNow: () => MOCK_NOW }));
jest.mock('../src/lib/confirm', () => ({
  confirmAction: (options: unknown) => mockConfirmAction(options),
  confirmDestructive: (options: unknown) => mockConfirmDestructive(options),
}));
jest.mock('../src/hooks/useShareVisits', () => ({
  useShareVisits: () =>
    mockShareVisits === null
      ? { status: 'loading', retry: jest.fn() }
      : { status: 'ready', data: mockShareVisits, retry: jest.fn() },
}));
jest.mock('../src/hooks/useContacts', () => ({
  useContacts: () =>
    mockContacts === null
      ? { status: 'loading', retry: jest.fn() }
      : { status: 'ready', data: mockContacts, retry: jest.fn() },
}));
jest.mock('../src/hooks/usePublicProfiles', () => ({
  usePublicProfiles: () => new Map([['ana', { name: 'Ana Souza', photo: 'data:photo' }]]),
}));
jest.mock('../src/lib/listener-denials', () => ({ reportListenerDenied: jest.fn() }));
jest.mock('../src/modules/social/visits.service', () => ({
  shareVisits: (uid: string) => mockShare(uid),
  stopSharingVisits: (uid: string) => mockStop(uid),
  recordVisit: (options: unknown) => mockRecordVisit(options),
  removeVisitors: (uid: string, visitorUids: string[]) => mockRemoveVisitors(uid, visitorUids),
  removeOldVisitors: (uid: string, now: number) => mockRemoveOldVisitors(uid, now),
  removeOldMadeVisits: (uid: string, now: number) => mockRemoveOldMadeVisits(uid, now),
  readShareVisits: (uid: string) => mockReadShareVisits(uid),
  subscribeVisitors: (uid: string, onData: (visits: Visit[]) => void, onError: unknown) => {
    mockSubscribeVisitors(uid, onData, onError);
    mockVisitsListener = onData;
    return () => {
      mockVisitsListener = null;
    };
  },
}));

let root: Root;

beforeEach(async () => {
  root = createRoot();
  jest.clearAllMocks();
  mockIsConnected = true;
  mockShareVisits = false;
  mockContacts = [];
  mockVisitsListener = null;
  await AsyncStorage.clear();
});

afterEach(() => {
  act(() => root.unmount());
});

async function renderHook<Result>(useHook: () => Result): Promise<() => Result> {
  let result: Result;
  function Probe() {
    result = useHook();
    return null;
  }
  await act(async () => {
    root.render(<Probe />);
  });
  return () => result;
}

const confirmLast = async (mockConfirm: jest.Mock) => {
  const options = mockConfirm.mock.calls.at(-1)?.[0];
  await act(async () => {
    options.onConfirm();
  });
  return options;
};

describe('useVisitSharingSwitch', () => {
  it('should start off by default (opt-in)', async () => {
    const result = await renderHook(useVisitSharingSwitch);
    expect(result().value).toBe(false);
    expect(result().isDisabled).toBe(false);
  });

  it('should stay disabled while the setting is loading', async () => {
    mockShareVisits = null;
    const result = await renderHook(useVisitSharingSwitch);
    expect(result().isDisabled).toBe(true);
  });

  it('should show the consent text before turning on and write nothing until confirmed', async () => {
    const result = await renderHook(useVisitSharingSwitch);
    act(() => result().onValueChange(true));
    expect(mockConfirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Compartilhar suas visitas?',
        message:
          'Suas visitas a perfis de contatos passam a ser mostradas a quem também compartilha. Você verá quem visitou o seu perfil.',
        confirmLabel: 'Compartilhar',
      }),
    );
    expect(mockShare).not.toHaveBeenCalled();
  });

  it('should turn on after the confirmation', async () => {
    const result = await renderHook(useVisitSharingSwitch);
    act(() => result().onValueChange(true));
    await confirmLast(mockConfirmAction);
    expect(mockShare).toHaveBeenCalledWith('me');
    expect(mockShowSnackbar).not.toHaveBeenCalled();
  });

  it('should ask before turning off and show "Visitas apagadas." when done', async () => {
    mockShareVisits = true;
    const result = await renderHook(useVisitSharingSwitch);
    act(() => result().onValueChange(false));
    const options = await confirmLast(mockConfirmDestructive);
    expect(options).toEqual(
      expect.objectContaining({
        title: 'Parar de compartilhar?',
        message: 'As visitas que você fez e a sua lista de visitantes serão apagadas.',
        confirmLabel: 'Parar e apagar',
      }),
    );
    expect(mockStop).toHaveBeenCalledWith('me');
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Visitas apagadas.' }),
    );
  });

  it('should write nothing without connection', async () => {
    mockIsConnected = false;
    const result = await renderHook(useVisitSharingSwitch);
    act(() => result().onValueChange(true));
    await confirmLast(mockConfirmAction);
    expect(mockShare).not.toHaveBeenCalled();
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Sem conexão com a internet.' }),
    );
  });

  it('should keep the switch as it was and warn when the server refuses', async () => {
    mockShareVisits = true;
    mockStop.mockRejectedValueOnce(new Error('denied'));
    const result = await renderHook(useVisitSharingSwitch);
    act(() => result().onValueChange(false));
    await confirmLast(mockConfirmDestructive);
    expect(result().value).toBe(true);
    expect(mockShowSnackbar).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Não foi possível salvar. Tente de novo.' }),
    );
  });
});

describe('useRecordVisit', () => {
  it('should record the visit to the opened profile once', async () => {
    await renderHook(() => useRecordVisit('ana'));
    expect(mockRecordVisit).toHaveBeenCalledTimes(1);
    expect(mockRecordVisit).toHaveBeenCalledWith(
      expect.objectContaining({ visitorUid: 'me', ownerUid: 'ana' }),
    );
  });
});

describe('useRecentVisitors', () => {
  it('should be hidden and not listen when I do not share', async () => {
    const result = await renderHook(useRecentVisitors);
    expect(result()).toEqual({ status: 'hidden' });
    expect(mockSubscribeVisitors).not.toHaveBeenCalled();
  });

  it('should show contacts’ visits with the public name and photo', async () => {
    mockShareVisits = true;
    mockContacts = [{ id: 'ana', name: 'Ana' }, { id: 'bruno', name: 'Bruno Lima' }];
    const result = await renderHook(useRecentVisitors);
    await act(async () => {
      mockVisitsListener?.([
        { visitorUid: 'ana', visitedAt: NOW - 60000 },
        { visitorUid: 'bruno', visitedAt: NOW - DAY },
      ]);
    });
    expect(result()).toEqual({
      status: 'ready',
      visitors: [
        { visitorUid: 'ana', visitedAt: NOW - 60000, name: 'Ana Souza', photo: 'data:photo' },
        { visitorUid: 'bruno', visitedAt: NOW - DAY, name: 'Bruno Lima', photo: undefined },
      ],
    });
  });

  it('should be empty when nobody visited', async () => {
    mockShareVisits = true;
    const result = await renderHook(useRecentVisitors);
    await act(async () => {
      mockVisitsListener?.([]);
    });
    expect(result()).toEqual({ status: 'ready', visitors: [] });
  });

  it('should clean up old visits and visits of non contacts once, when opened', async () => {
    mockShareVisits = true;
    mockContacts = [{ id: 'ana', name: 'Ana' }];
    await renderHook(useRecentVisitors);
    await act(async () => {
      mockVisitsListener?.([
        { visitorUid: 'ana', visitedAt: NOW - 31 * DAY },
        { visitorUid: 'eve', visitedAt: NOW - DAY },
      ]);
    });
    await act(async () => {
      mockVisitsListener?.([]);
    });
    expect(mockRemoveVisitors).toHaveBeenCalledTimes(1);
    expect(mockRemoveVisitors).toHaveBeenCalledWith('me', ['ana', 'eve']);
    expect(mockRemoveOldVisitors).toHaveBeenCalledTimes(1);
  });

  it('should wait for the contacts before cleaning up', async () => {
    mockShareVisits = true;
    mockContacts = null;
    const result = await renderHook(useRecentVisitors);
    await act(async () => {
      mockVisitsListener?.([{ visitorUid: 'eve', visitedAt: NOW - DAY }]);
    });
    expect(result().status).toBe('loading');
    expect(mockRemoveVisitors).not.toHaveBeenCalled();
  });
});

describe('runVisitCleanup (W47 at app open)', () => {
  it('should clean my list only when I share', async () => {
    await runVisitCleanup('me', NOW);
    expect(mockRemoveOldVisitors).not.toHaveBeenCalled();

    mockReadShareVisits.mockResolvedValueOnce(true);
    await runVisitCleanup('me', NOW);
    expect(mockRemoveOldVisitors).toHaveBeenCalledWith('me', NOW);
  });

  it('should check the visits I made at most once a day', async () => {
    await runVisitCleanup('me', NOW);
    await runVisitCleanup('me', NOW + DAY - 1);
    expect(mockRemoveOldMadeVisits).toHaveBeenCalledTimes(1);

    await runVisitCleanup('me', NOW + DAY);
    expect(mockRemoveOldMadeVisits).toHaveBeenCalledTimes(2);
    expect(await AsyncStorage.getItem(madeVisitsCleanupKey('me'))).toBe(String(NOW + DAY));
  });

  it('should try again next time when the clean-up fails', async () => {
    mockRemoveOldMadeVisits.mockRejectedValueOnce(new Error('offline'));
    await expect(runVisitCleanup('me', NOW)).resolves.toBeUndefined();
    await runVisitCleanup('me', NOW + 1);
    expect(mockRemoveOldMadeVisits).toHaveBeenCalledTimes(2);
  });
});
