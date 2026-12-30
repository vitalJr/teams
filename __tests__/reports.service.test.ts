// Denúncia no banco (STEP-SOC-09, W48): o que é gravado (com e sem o W9), a
// prévia copiada e as leituras de conferência e do W30.
import {
  readHasBlocked,
  readHasReported,
  readMyReports,
  writeReport,
} from '../src/modules/social/reports.service';
import type { ReportTarget } from '../src/lib/reports';

const mockData: Record<string, unknown> = {};
const mockGet = jest.fn(async (path: string) => ({
  val: () => mockData[path] ?? null,
  exists: () => mockData[path] !== undefined,
}));
const mockUpdate = jest.fn(async (_target: unknown, _changes: Record<string, unknown>) => undefined);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  get: (path: string) => mockGet(path),
  update: (target: unknown, changes: Record<string, unknown>) => mockUpdate(target, changes),
  push: () => ({ key: 'r1' }),
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));
jest.mock('../src/modules/auth/auth.service', () => ({ requireUser: jest.fn() }));
const mockLoadPostPreview = jest.fn(async (..._args: unknown[]) => 'data:image/jpeg;base64,AAA');
jest.mock('../src/modules/social/post-images', () => ({
  loadPostPreview: (...args: unknown[]) => mockLoadPostPreview(...args),
}));

const TS = { '.sv': 'timestamp' };
const writtenChanges = () => mockUpdate.mock.calls[0]?.[1] ?? {};
const scrap: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'bob',
  authorName: 'Bob',
  ownerUid: 'alice',
  contentId: 's1',
  text: 'oi',
};

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of Object.keys(mockData)) delete mockData[key];
});

describe('writeReport (W48)', () => {
  it('should write the report and the whole W9 in one operation', async () => {
    await writeReport({
      reporterUid: 'carol',
      target: scrap,
      reason: 'spam',
      blockCopy: { id: 'bob', name: 'Bob', email: 'bob@x.com' },
    });
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(writtenChanges()).toEqual({
      'blocks/carol/bob': { name: 'Bob', email: 'bob@x.com', createdAt: TS },
      'contacts/carol/bob': null,
      'contacts/bob/carol': null,
      'contactRequests/carol/bob': null,
      'sentRequests/bob/carol': null,
      'contactRequests/bob/carol': null,
      'sentRequests/carol/bob': null,
      'reports/bob/r1': { contentType: 'scrap', reason: 'spam', createdAt: TS },
      'reportCopies/bob/r1': { reporterUid: 'carol', contentId: 's1', ownerUid: 'alice', text: 'oi' },
      'socialOut/carol/reports/scrap_alice_s1': { authorUid: 'bob', reportId: 'r1' },
    });
  });

  it('should not repeat the block when the author is already blocked', async () => {
    await writeReport({ reporterUid: 'carol', target: scrap, reason: 'spam', blockCopy: null });
    expect(Object.keys(writtenChanges()).some(path => path.startsWith('blocks/'))).toBe(false);
    expect(Object.keys(writtenChanges()).some(path => path.startsWith('contacts/'))).toBe(false);
  });

  it('should copy the preview of a post with photo from the cache or the database', async () => {
    await writeReport({
      reporterUid: 'bob',
      target: { ...scrap, contentType: 'post', authorUid: 'alice', ownerUid: 'alice', contentId: 'p1', hasPhoto: true },
      reason: 'inappropriate',
      blockCopy: null,
    });
    expect(mockLoadPostPreview).toHaveBeenCalledWith('alice', 'p1', true);
    expect(writtenChanges()['reportCopies/alice/r1']).toMatchObject({
      preview: 'data:image/jpeg;base64,AAA',
    });
  });

  it('should not read any preview for a post without photo', async () => {
    await writeReport({
      reporterUid: 'bob',
      target: { ...scrap, contentType: 'post', authorUid: 'alice', ownerUid: 'alice', contentId: 'p1', hasPhoto: false },
      reason: 'spam',
      blockCopy: null,
    });
    expect(mockLoadPostPreview).not.toHaveBeenCalled();
  });

  it('should write nothing when the preview cannot be read', async () => {
    mockLoadPostPreview.mockRejectedValueOnce(new Error('denied'));
    await expect(
      writeReport({
        reporterUid: 'bob',
        target: { ...scrap, contentType: 'post', hasPhoto: true },
        reason: 'spam',
        blockCopy: null,
      }),
    ).rejects.toThrow('denied');
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('reads', () => {
  it('should tell whether I already reported the content (my socialOut entry)', async () => {
    mockData['socialOut/carol/reports/scrap_alice_s1'] = { authorUid: 'bob', reportId: 'r0' };
    await expect(readHasReported('carol', scrap)).resolves.toBe(true);
    await expect(readHasReported('carol', { contentType: 'scrap', ownerUid: 'alice', contentId: 's2' })).resolves.toBe(false);
  });

  it('should tell whether I already blocked the author', async () => {
    mockData['blocks/carol/bob'] = { name: 'Bob', email: '', createdAt: 1 };
    await expect(readHasBlocked('carol', 'bob')).resolves.toBe(true);
    await expect(readHasBlocked('carol', 'dave')).resolves.toBe(false);
  });

  it('should list my reports for the W30 and skip malformed entries', async () => {
    mockData['socialOut/carol/reports'] = {
      scrap_alice_s1: { authorUid: 'bob', reportId: 'r1' },
      broken: { authorUid: 'bob' },
    };
    await expect(readMyReports('carol')).resolves.toEqual([
      { contentKey: 'scrap_alice_s1', authorUid: 'bob', reportId: 'r1' },
    ]);
  });

  it('should list no reports when there are none', async () => {
    await expect(readMyReports('carol')).resolves.toEqual([]);
  });
});
