// Recados no banco (STEP-SOC-02): leitura A32, envio W33, exclusão W34.
import { TimeoutError } from '../src/lib/timeout';
import { parseWrittenScraps } from '../src/modules/social/scraps.schema';
import {
  deleteScrap,
  readMyLastScrapAt,
  readOlderScraps,
  sendScrap,
  subscribeLatestScraps,
} from '../src/modules/social/scraps.service';

type Constraint = { kind: string; value: unknown; key?: string };
type Target = { path: string; constraints: Constraint[] };
type Snapshot = { forEach: (visit: (child: any) => void) => void; val: () => unknown };

const mockUpdate = jest.fn((_target: Target, _changes: unknown): Promise<void> => Promise.resolve());
const mockGet = jest.fn((_target: Target): Promise<Snapshot> => Promise.resolve(snapshotOf(null)));
const mockListeners: { target: Target; onData: (snapshot: Snapshot) => void; onError: (error: Error) => void }[] = [];
let mockPushKey: string | null = 'newKey';

function snapshotOf(value: Record<string, unknown> | number | null): Snapshot {
  return {
    val: () => value,
    forEach: visit => {
      if (value !== null && typeof value === 'object') {
        Object.entries(value).forEach(([childKey, childValue]) =>
          visit({ key: childKey, val: () => childValue, ref: { toString: () => childKey } }),
        );
      }
    },
  };
}

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => ({ path, constraints: [] }),
  query: (target: Target, ...constraints: Constraint[]) => ({ path: target.path, constraints }),
  orderByChild: (value: string) => ({ kind: 'orderByChild', value }),
  endAt: (value: number, key?: string) => ({ kind: 'endAt', value, key }),
  limitToLast: (value: number) => ({ kind: 'limitToLast', value }),
  serverTimestamp: () => 'TS',
  push: () => ({ key: mockPushKey }),
  update: (target: Target, changes: unknown) => mockUpdate(target, changes),
  get: (target: Target) => mockGet(target),
  onValue: (target: Target, onData: (snapshot: Snapshot) => void, onError: (error: Error) => void) => {
    mockListeners.push({ target, onData, onError });
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const storedScrap = (createdAt: number, authorUid = 'bruno') => ({
  authorUid,
  authorName: 'Bruno',
  text: 'oi',
  createdAt,
});

beforeEach(() => {
  // Registro fora do formato avisa no console em desenvolvimento.
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  mockUpdate.mockClear();
  mockGet.mockClear();
  mockListeners.length = 0;
  mockPushKey = 'newKey';
  jest.useRealTimers();
});

describe('subscribeLatestScraps (A32)', () => {
  it('should listen ordered by createdAt with the given limit and deliver valid scraps', () => {
    const onData = jest.fn();
    subscribeLatestScraps('ana', 20, onData, jest.fn());

    expect(mockListeners[0]?.target).toEqual({
      path: 'scraps/ana',
      constraints: [
        { kind: 'orderByChild', value: 'createdAt' },
        { kind: 'limitToLast', value: 20 },
      ],
    });
    mockListeners[0]?.onData(
      snapshotOf({ s1: storedScrap(10), broken: { text: 'sem autor' } }),
    );
    expect(onData).toHaveBeenCalledWith([{ id: 's1', ...storedScrap(10) }]);
  });

  it('should pass the cancellation by the rules to onError', () => {
    const onError = jest.fn();
    subscribeLatestScraps('ana', 20, jest.fn(), onError);
    const denied = Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
    mockListeners[0]?.onError(denied);
    expect(onError).toHaveBeenCalledWith(denied);
  });
});

describe('readOlderScraps ("Ver mais")', () => {
  it('should read the 20 before the cursor and leave the cursor out', async () => {
    mockGet.mockResolvedValueOnce(
      snapshotOf({ s0: storedScrap(5), s1: storedScrap(10) }),
    );
    const cursor = { id: 's1', ...storedScrap(10) };

    const older = await readOlderScraps('ana', cursor);

    expect(mockGet.mock.calls[0]?.[0]).toEqual({
      path: 'scraps/ana',
      constraints: [
        { kind: 'orderByChild', value: 'createdAt' },
        { kind: 'endAt', value: 10, key: 's1' },
        { kind: 'limitToLast', value: 21 },
      ],
    });
    expect(older.map(item => item.id)).toEqual(['s0']);
  });
});

describe('sendScrap (W33)', () => {
  it('should write the three paths in one update with a push key', async () => {
    await sendScrap({ authorUid: 'bruno', authorName: 'Bruno', ownerUid: 'ana', text: ' oi ' });

    expect(mockUpdate).toHaveBeenCalledWith(
      { path: '', constraints: [] },
      {
        'scraps/ana/newKey': { authorUid: 'bruno', authorName: 'Bruno', text: 'oi', createdAt: 'TS' },
        'socialOut/bruno/scraps/newKey': { ownerUid: 'ana' },
        'socialRate/bruno/scrap': { at: 'TS', id: 'newKey' },
      },
    );
  });

  it('should reject without writing when no key is generated', async () => {
    mockPushKey = null;
    await expect(
      sendScrap({ authorUid: 'bruno', authorName: 'Bruno', ownerUid: 'ana', text: 'oi' }),
    ).rejects.toThrow();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should give up after 15 s without an answer', async () => {
    jest.useFakeTimers();
    mockUpdate.mockReturnValueOnce(new Promise(() => undefined));
    const sending = sendScrap({ authorUid: 'bruno', authorName: 'Bruno', ownerUid: 'ana', text: 'oi' });
    jest.advanceTimersByTime(15000);
    await expect(sending).rejects.toBeInstanceOf(TimeoutError);
  });
});

describe('readMyLastScrapAt', () => {
  it('should read socialRate/{uid}/scrap/at', async () => {
    mockGet.mockResolvedValueOnce(snapshotOf(1234));
    await expect(readMyLastScrapAt('bruno')).resolves.toBe(1234);
    expect(mockGet.mock.calls[0]?.[0].path).toBe('socialRate/bruno/scrap/at');
  });

  it('should return null when I never sent a scrap', async () => {
    await expect(readMyLastScrapAt('bruno')).resolves.toBeNull();
  });
});

describe('deleteScrap (W34)', () => {
  it('should delete the scrap and, for the author, the "I wrote" entry', async () => {
    await deleteScrap({ myUid: 'bruno', ownerUid: 'ana', authorUid: 'bruno', scrapId: 's1' });
    expect(mockUpdate.mock.calls[0]?.[1]).toEqual({
      'scraps/ana/s1': null,
      'socialOut/bruno/scraps/s1': null,
    });
  });
});

describe('parseWrittenScraps', () => {
  it('should list the valid entries of socialOut/me/scraps', () => {
    expect(
      parseWrittenScraps({ w1: { ownerUid: 'ana' }, w2: { ownerUid: '' }, w3: 'x' }),
    ).toEqual([{ scrapId: 'w1', ownerUid: 'ana' }]);
  });

  it('should return an empty list for a missing node', () => {
    expect(parseWrittenScraps(null)).toEqual([]);
  });
});
