// Ponto único nas telas (STEP-DEL-01): useDeletedUser(s), a limpeza tardia e
// os gatilhos. O store do módulo vale para o arquivo todo: cada teste usa
// pessoas próprias.
import React, { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot, type Root } from 'test-renderer';
import {
  useAnnounceDeletedWhileOpen,
  useDeletedUser,
  useDeletedUsers,
  useRecheckDeletedWhenRemoved,
  useWasDeletedWhileOpen,
} from '../src/hooks/useDeletedUsers';
import type { SubscriptionResult } from '../src/hooks/useSubscription';
import { useWithoutDeletedUsers } from '../src/hooks/useWithoutDeletedUsers';

const mockMarkers: Record<string, boolean> = {};
const mockListeners: Record<
  string,
  (snapshot: { exists: () => boolean }) => void
> = {};
const mockGet = jest.fn(async (path: string) => ({
  exists: () => mockMarkers[path] === true,
}));
const mockUpdate = jest.fn(
  async (_ref: unknown, _changes: unknown) => undefined,
);
const mockStopListening = jest.fn();

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: (path: string) => mockGet(path),
  update: (target: unknown, changes: unknown) => mockUpdate(target, changes),
  onValue: (
    path: string,
    onData: (snapshot: { exists: () => boolean }) => void,
  ) => {
    mockListeners[path] = onData;
    return mockStopListening;
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/auth/auth.service', () => ({
  subscribeAuthState: () => () => undefined,
  requireUser: () => ({ uid: 'me' }),
}));

const ready = <T,>(data: T): SubscriptionResult<T> => ({
  status: 'ready',
  data,
  retry: () => undefined,
});

/** Espera as leituras falsas (promessas) e os renders que elas causam. */
async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

let root: Root;
let latest: unknown;

async function render(element: React.ReactElement) {
  await act(async () => {
    root.render(element);
  });
  await flush();
}

beforeEach(() => {
  root = createRoot();
  latest = undefined;
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => root.unmount());
});

function DeletedUserProbe({ uid, isLive }: { uid: string; isLive?: boolean }) {
  latest = useDeletedUser(uid, { isLive });
  return null;
}

function DeletedUsersProbe({ uids }: { uids: string[] }) {
  latest = useDeletedUsers(uids);
  return null;
}

describe('useDeletedUser', () => {
  it('should be false for a person without the marker', async () => {
    await render(<DeletedUserProbe uid="alive1" />);
    expect(latest).toBe(false);
  });

  it('should become true once the marker is read', async () => {
    mockMarkers['deletedUsers/gone1'] = true;
    await render(<DeletedUserProbe uid="gone1" />);
    expect(latest).toBe(true);
  });

  it('should switch to true when the live marker appears with the screen open', async () => {
    await render(<DeletedUserProbe uid="live1" isLive />);
    expect(latest).toBe(false);

    await act(async () => {
      mockListeners['deletedUsers/live1']?.({ exists: () => true });
    });

    expect(latest).toBe(true);
  });

  it('should stop listening to the marker when the screen closes', async () => {
    await render(<DeletedUserProbe uid="live2" isLive />);
    await act(async () => root.unmount());
    root = createRoot();
    expect(mockStopListening).toHaveBeenCalledTimes(1);
  });

  it('should not listen without isLive', async () => {
    await render(<DeletedUserProbe uid="quiet1" />);
    expect(mockListeners['deletedUsers/quiet1']).toBeUndefined();
  });
});

function DeletedWhileOpenProbe({ uid }: { uid: string }) {
  useDeletedUser(uid, { isLive: true });
  latest = useWasDeletedWhileOpen(uid);
  useAnnounceDeletedWhileOpen(uid, 'Esta conta foi excluída.');
  return null;
}

describe('useWasDeletedWhileOpen and useAnnounceDeletedWhileOpen', () => {
  let announce: jest.SpyInstance;
  beforeEach(() => {
    announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
  });
  afterEach(() => announce.mockRestore());

  it('should be false and silent when the account was already deleted on opening', async () => {
    mockMarkers['deletedUsers/before1'] = true;
    await render(<DeletedWhileOpenProbe uid="before1" />);

    expect(latest).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it('should be true and announce once when the marker appears with the screen open', async () => {
    await render(<DeletedWhileOpenProbe uid="during1" />);
    expect(latest).toBe(false);

    await act(async () => {
      mockListeners['deletedUsers/during1']?.({ exists: () => true });
    });

    expect(latest).toBe(true);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Esta conta foi excluída.');
  });

  it('should stay silent while the account has no marker', async () => {
    await render(<DeletedWhileOpenProbe uid="alive9" />);

    expect(latest).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });
});

describe('useDeletedUsers', () => {
  it('should return only the uids with the marker, reading each once', async () => {
    mockMarkers['deletedUsers/gone2'] = true;
    await render(<DeletedUsersProbe uids={['gone2', 'alive2', 'gone2']} />);

    expect([...(latest as Set<string>)]).toEqual(['gone2']);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('should not read again on a new render with the same people', async () => {
    await render(<DeletedUsersProbe uids={['alive3']} />);
    await render(<DeletedUsersProbe uids={['alive3']} />);
    expect(mockGet).toHaveBeenCalledTimes(1);
  });
});

type Person = { id: string; name: string };

function WithoutDeletedProbe({
  people,
  waitsForMarkers,
  removesLeftovers,
}: {
  people: Person[];
  waitsForMarkers?: boolean;
  removesLeftovers?: boolean;
}) {
  latest = useWithoutDeletedUsers(ready(people), {
    list: 'blocks',
    waitsForMarkers,
    removesLeftovers,
  });
  return null;
}

describe('useWithoutDeletedUsers (BR-DEL-007, Q-DM-14 = A)', () => {
  it('should hide the person with the marker and keep the others', async () => {
    mockMarkers['deletedUsers/gone4'] = true;
    await render(
      <WithoutDeletedProbe
        people={[
          { id: 'gone4', name: 'Ana' },
          { id: 'alive4', name: 'Bia' },
        ]}
      />,
    );

    expect(latest).toMatchObject({
      status: 'ready',
      data: [{ id: 'alive4', name: 'Bia' }],
    });
  });

  it('should delete the leftover entry of the deleted account once', async () => {
    mockMarkers['deletedUsers/gone5'] = true;
    const people = [{ id: 'gone5', name: 'Ana' }];
    await render(<WithoutDeletedProbe people={people} removesLeftovers />);
    await render(<WithoutDeletedProbe people={[...people]} removesLeftovers />);

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith('', { 'blocks/me/gone5': null });
  });

  it('should not delete anything without removesLeftovers', async () => {
    mockMarkers['deletedUsers/gone6'] = true;
    await render(
      <WithoutDeletedProbe people={[{ id: 'gone6', name: 'Ana' }]} />,
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should stay loading until the markers arrive when it waits for them', async () => {
    let finishRead: (value: { exists: () => boolean }) => void = () =>
      undefined;
    mockGet.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finishRead = resolve;
        }),
    );
    await render(
      <WithoutDeletedProbe
        people={[{ id: 'slow7', name: 'Ana' }]}
        waitsForMarkers
      />,
    );
    expect(latest).toMatchObject({ status: 'loading' });

    await act(async () => finishRead({ exists: () => false }));

    expect(latest).toMatchObject({ status: 'ready', data: [{ id: 'slow7' }] });
  });

  it('should show the person as today when the marker read fails', async () => {
    mockGet.mockRejectedValueOnce(new Error('offline'));
    await render(
      <WithoutDeletedProbe
        people={[{ id: 'fail8', name: 'Ana' }]}
        waitsForMarkers
      />,
    );
    expect(latest).toMatchObject({ status: 'ready', data: [{ id: 'fail8' }] });
  });
});

function RecheckProbe({ uids }: { uids: string[] | undefined }) {
  useRecheckDeletedWhenRemoved(uids);
  return null;
}

describe('useRecheckDeletedWhenRemoved', () => {
  it('should read the marker again for a uid that leaves the list', async () => {
    await render(<RecheckProbe uids={['keep9', 'leave9']} />);
    await render(<RecheckProbe uids={['keep9']} />);

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('deletedUsers/leave9');
  });

  it('should not count a list that is loading as a removal', async () => {
    await render(<RecheckProbe uids={['keep10']} />);
    await render(<RecheckProbe uids={undefined} />);
    expect(mockGet).not.toHaveBeenCalled();
  });
});
