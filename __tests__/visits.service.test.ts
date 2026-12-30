// Visitas no banco (STEP-SOC-08, W44, W46 e W47): o que é lido antes e o
// que é gravado; negações do W44 são silenciosas e o W46 repete uma vez.
import {
  recordVisit,
  removeOldMadeVisits,
  removeOldVisitors,
  stopSharingVisits,
} from '../src/modules/social/visits.service';
import { VISIT_INTERVAL_MS, VISIT_RETENTION_MS } from '../src/lib/visits';

const mockData: Record<string, unknown> = {};
const mockQueries: unknown[] = [];
const mockGet = jest.fn(async (target: any) => {
  if (typeof target === 'object' && target.query) {
    mockQueries.push(target);
    return { val: () => mockData[`query:${target.path}`] ?? null };
  }
  return { val: () => mockData[target] ?? null };
});
const mockUpdate = jest.fn(async (_target: unknown, _changes: Record<string, unknown>) => undefined);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: (target: unknown) => mockGet(target),
  update: (target: unknown, changes: Record<string, unknown>) => mockUpdate(target, changes),
  query: (path: string, ...constraints: unknown[]) => ({ query: true, path, constraints }),
  orderByChild: (child: string) => ({ orderByChild: child }),
  endAt: (value: number) => ({ endAt: value }),
  limitToLast: (count: number) => ({ limitToLast: count }),
  onValue: jest.fn(),
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const NOW = 1_000_000_000;
const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });
const writtenChanges = () => mockUpdate.mock.calls.map(call => call[1]);

beforeEach(() => {
  jest.clearAllMocks();
  mockQueries.length = 0;
  for (const key of Object.keys(mockData)) delete mockData[key];
});

describe('recordVisit (W44)', () => {
  const visit = () => recordVisit({ visitorUid: 'bob', ownerUid: 'alice', serverNow: () => NOW });

  it('should write nothing when I do not share my visits', async () => {
    await visit();
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockGet).not.toHaveBeenCalledWith('visits/alice/bob');
  });

  it('should write the visit and the entry when I share and there is no visit yet', async () => {
    mockData['visitSettings/bob'] = { shareVisits: true, updatedAt: 1 };
    await visit();
    expect(writtenChanges()).toEqual([
      { 'visits/alice/bob': { visitedAt: { '.sv': 'timestamp' } }, 'socialOut/bob/visits/alice': true },
    ]);
  });

  it('should keep the first time within the hour', async () => {
    mockData['visitSettings/bob'] = { shareVisits: true, updatedAt: 1 };
    mockData['visits/alice/bob'] = { visitedAt: NOW - VISIT_INTERVAL_MS + 60000 };
    await visit();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should write again after an hour', async () => {
    mockData['visitSettings/bob'] = { shareVisits: true, updatedAt: 1 };
    mockData['visits/alice/bob'] = { visitedAt: NOW - VISIT_INTERVAL_MS };
    await visit();
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it('should ignore in silence a denial (the owner does not share)', async () => {
    mockData['visitSettings/bob'] = { shareVisits: true, updatedAt: 1 };
    mockUpdate.mockRejectedValueOnce(denied());
    await expect(visit()).resolves.toBeUndefined();
  });

  it('should never record a visit to my own profile', async () => {
    await recordVisit({ visitorUid: 'bob', ownerUid: 'bob', serverNow: () => NOW });
    expect(mockGet).not.toHaveBeenCalled();
  });
});

describe('stopSharingVisits (W46)', () => {
  it('should delete my visitors and the visits I made in one operation', async () => {
    mockData['socialOut/bob/visits'] = { alice: true };
    await stopSharingVisits('bob');
    expect(writtenChanges()).toEqual([
      {
        'visitSettings/bob': { shareVisits: false, updatedAt: { '.sv': 'timestamp' } },
        'visits/bob': null,
        'visits/alice/bob': null,
        'socialOut/bob/visits/alice': null,
      },
    ]);
  });

  it('should read again and retry once when denied', async () => {
    mockData['socialOut/bob/visits'] = { alice: true };
    mockUpdate.mockRejectedValueOnce(denied());
    await stopSharingVisits('bob');
    expect(mockUpdate).toHaveBeenCalledTimes(2);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('should fail when denied twice', async () => {
    mockUpdate.mockRejectedValue(denied());
    await expect(stopSharingVisits('bob')).rejects.toThrow('denied');
    mockUpdate.mockReset();
  });
});

describe('W47 clean-up', () => {
  it('should delete the visits older than 30 days from my list', async () => {
    mockData['query:visits/me'] = { ana: { visitedAt: 1 } };
    await removeOldVisitors('me', NOW);
    expect(mockQueries[0]).toEqual({
      query: true,
      path: 'visits/me',
      constraints: [{ orderByChild: 'visitedAt' }, { endAt: NOW - VISIT_RETENTION_MS }],
    });
    expect(writtenChanges()).toEqual([{ 'visits/me/ana': null }]);
  });

  it('should write nothing when no visit is old', async () => {
    await removeOldVisitors('me', NOW);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('should check each visit I made and delete the old ones with their entries', async () => {
    mockData['socialOut/me/visits'] = { ana: true, bruno: true, carla: true };
    mockData['visits/ana/me'] = { visitedAt: NOW - VISIT_RETENTION_MS };
    mockData['visits/bruno/me'] = { visitedAt: NOW - 1000 };
    await removeOldMadeVisits('me', NOW);
    expect(writtenChanges()).toEqual([
      {
        'visits/ana/me': null,
        'socialOut/me/visits/ana': null,
        'socialOut/me/visits/carla': null,
      },
    ]);
  });
});
