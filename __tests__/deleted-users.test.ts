// Ponto único "conta excluída?" (STEP-DEL-01, A27): cache da sessão dos
// marcadores `deletedUsers/{uid}`.
import {
  areMarkersSettled,
  buildLeftoverCleanup,
  createDeletedUsers,
  isMarkedDeleted,
  withoutDeleted,
  type DeletedUsersSnapshot,
} from '../src/lib/deleted-users';

type PendingRead = {
  uid: string;
  resolve: (isDeleted: boolean) => void;
  reject: (error: Error) => void;
};

/** Leitura falsa do marcador, resolvida à mão pelo teste. */
function createFakeReads() {
  const pending: PendingRead[] = [];
  const readMarker = jest.fn(
    (uid: string) =>
      new Promise<boolean>((resolve, reject) => {
        pending.push({ uid, resolve, reject });
      }),
  );
  const take = (uid: string): PendingRead => {
    const index = pending.findIndex(read => read.uid === uid);
    const [read] = pending.splice(index, 1);
    if (read === undefined) {
      throw new Error(`no pending read for ${uid}`);
    }
    return read;
  };
  const settle = async (uid: string, isDeleted: boolean) => {
    take(uid).resolve(isDeleted);
    await Promise.resolve();
  };
  const fail = async (uid: string) => {
    take(uid).reject(new Error('offline'));
    await Promise.resolve();
  };
  return { readMarker, settle, fail };
}

describe('createDeletedUsers', () => {
  it('should read each uid once and mark it checking meanwhile', () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);

    store.check(['ana', 'bia', 'ana']);
    store.check(['ana']);

    expect(reads.readMarker).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot().get('ana')).toBe('checking');
  });

  it('should keep a marker that exists as deleted', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);

    store.check(['ana']);
    await reads.settle('ana', true);

    expect(isMarkedDeleted(store.getSnapshot(), 'ana')).toBe(true);
  });

  it('should keep a missing marker as alive for the session without reading again', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);

    store.check(['ana']);
    await reads.settle('ana', false);
    store.check(['ana']);

    expect(store.getSnapshot().get('ana')).toBe('alive');
    expect(reads.readMarker).toHaveBeenCalledTimes(1);
  });

  it('should mark a failed read and read again on the next check', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);

    store.check(['ana']);
    await reads.fail('ana');
    expect(store.getSnapshot().get('ana')).toBe('failed');

    store.check(['ana']);
    expect(reads.readMarker).toHaveBeenCalledTimes(2);
  });

  it('should read again on recheck even with the alive value of the session', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);
    store.check(['ana']);
    await reads.settle('ana', false);

    const result = store.recheck('ana');
    await reads.settle('ana', true);

    await expect(result).resolves.toBe(true);
    expect(isMarkedDeleted(store.getSnapshot(), 'ana')).toBe(true);
  });

  it('should answer recheck of a known deletion without reading', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);
    store.setMarker('ana', true);

    await expect(store.recheck('ana')).resolves.toBe(true);
    expect(reads.readMarker).not.toHaveBeenCalled();
  });

  it('should resolve recheck as false when the read fails', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);

    const result = store.recheck('ana');
    await reads.fail('ana');

    await expect(result).resolves.toBe(false);
  });

  it('should never undo a deletion, the marker is never removed', () => {
    const store = createDeletedUsers(jest.fn());
    store.setMarker('ana', true);
    store.setMarker('ana', false);

    expect(store.getSnapshot().get('ana')).toBe('deleted');
  });

  it('should forget the alive values on clear and keep the deletions', () => {
    const store = createDeletedUsers(jest.fn());
    store.setMarker('ana', true);
    store.setMarker('bia', false);

    store.clear();

    expect(store.getSnapshot().get('ana')).toBe('deleted');
    expect(store.getSnapshot().has('bia')).toBe(false);
  });

  it('should ignore a read that ends after the session was cleared', async () => {
    const reads = createFakeReads();
    const store = createDeletedUsers(reads.readMarker);
    store.check(['ana']);

    store.clear();
    await reads.settle('ana', false);

    expect(store.getSnapshot().has('ana')).toBe(false);
  });

  it('should notify subscribers on each change and stop after unsubscribing', () => {
    const store = createDeletedUsers(jest.fn());
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    store.setMarker('ana', true);
    store.setMarker('ana', true);
    unsubscribe();
    store.setMarker('bia', true);

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('deleted users helpers', () => {
  const snapshot: DeletedUsersSnapshot = new Map([
    ['ana', 'deleted'],
    ['bia', 'alive'],
    ['caio', 'checking'],
    ['davi', 'failed'],
  ]);

  it('should say only a known marker is deleted', () => {
    expect(isMarkedDeleted(snapshot, 'ana')).toBe(true);
    expect(isMarkedDeleted(snapshot, 'caio')).toBe(false);
    expect(isMarkedDeleted(snapshot, 'eva')).toBe(false);
  });

  it('should be settled when every marker was read or failed', () => {
    expect(areMarkersSettled(snapshot, ['ana', 'bia', 'davi'])).toBe(true);
  });

  it('should not be settled while a marker is checking or was never asked', () => {
    expect(areMarkersSettled(snapshot, ['ana', 'caio'])).toBe(false);
    expect(areMarkersSettled(snapshot, ['eva'])).toBe(false);
  });

  it('should be settled for an empty list', () => {
    expect(areMarkersSettled(snapshot, [])).toBe(true);
  });

  it('should drop only the people with the marker, keeping the order', () => {
    const people = [{ id: 'bia' }, { id: 'ana' }, { id: 'davi' }];
    expect(withoutDeleted(people, snapshot, person => person.id)).toEqual([
      { id: 'bia' },
      { id: 'davi' },
    ]);
  });

  it('should delete only my entry of the deleted account', () => {
    expect(buildLeftoverCleanup('me', 'blocks', 'ana')).toEqual({
      'blocks/me/ana': null,
    });
    expect(buildLeftoverCleanup('me', 'sentRequests', 'ana')).toEqual({
      'sentRequests/me/ana': null,
    });
  });
});
