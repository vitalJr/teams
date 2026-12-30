// STEP-SOC-09 (DM-15, W48, Q-SOC-1 = C): `reports`, `reportCopies` and
// `socialOut/{uid}/reports` — only someone who can see the content writes a
// report, in the same operation as the block (W9) or with the author already
// blocked; the copy must equal the real content (text and, on a post, the
// preview: V15); one report per person per content; nobody reads either half;
// `reports` is never changed or deleted by the app; the W30 of the reported
// user deletes `reportCopies/me` whole, the W30 of the reporter deletes each
// copy with its entry, and `reports/{a}/{id}` stays with type, reason and date.
// rules-tests.md §13.9, rules-design §38.2–§38.3. Runs ONLY on the emulator:
//   npm run test:rules
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { after, before, beforeEach, describe, it } from 'node:test';

// src/lib uses extensionless imports (Metro resolves them); Node needs `.ts`.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const isExtensionless = specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier);
    return nextResolve(isExtensionless ? `${specifier}.ts` : specifier, context);
  },
});
const { buildAccountDeletionUpdate } = await import('../src/lib/account-deletion.ts');
const { buildReportWrite } = await import('../src/lib/reports.ts');
type ReportTarget = import('../src/lib/reports.ts').ReportTarget;
type ReportReason = import('../src/lib/reports.ts').ReportReason;

const NOW = { '.sv': 'timestamp' };

const NAMESPACE = 'demo-teams-social-reports';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

let env: RulesTestEnvironment;

const emailOf = (uid: string) => `${uid}@x.com`;
const emailKeyOf = (uid: string) => `${uid}@x,com`;
const db = (uid: string) => env.authenticatedContext(uid, { email: emailOf(uid) }).database(DB_URL);
const write = (uid: string, changes: Record<string, unknown>) => db(uid).ref().update(changes);

async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().update(data);
  });
}

async function readRaw(path: string): Promise<unknown> {
  let value: unknown = null;
  await env.withSecurityRulesDisabled(async context => {
    value = (await context.database(DB_URL).ref(path).get()).val();
  });
  return value;
}

const account = (uid: string) => ({
  [`users/${uid}`]: { name: uid, email: emailOf(uid), createdAt: 1 },
  [`publicProfiles/${uid}`]: { name: uid, updatedAt: 1 },
  [`userEmails/${emailKeyOf(uid)}`]: uid,
});
const entry = (uid: string) => ({ name: uid, email: emailOf(uid), createdAt: 1 });
const mutualContacts = (first: string, second: string) => ({
  [`contacts/${first}/${second}`]: entry(second),
  [`contacts/${second}/${first}`]: entry(first),
});

/** A preview at the size limit (JpegDataUrl(54639)): the copy compares ~55 k characters (V15). */
const PREVIEW = `data:image/jpeg;base64,${'A'.repeat(54600)}`;

const EVERYONE = ['alice', 'bob', 'carol', 'dave', 'eve', 'frank'];

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave is a bystander. Alice already blocked
 * Frank, whose old scrap is still on her profile. Bob wrote a scrap, a pending
 * and an approved testimonial and a comment on Alice's post.
 */
async function seedWorld() {
  await seed({
    ...EVERYONE.reduce((all, uid) => ({ ...all, ...account(uid) }), {}),
    ...mutualContacts('alice', 'bob'),
    ...mutualContacts('alice', 'carol'),
    ...mutualContacts('dave', 'carol'),
    'blocks/alice/frank': entry('frank'),
    'scraps/alice/s1': { authorUid: 'bob', authorName: 'bob', text: 'oi Alice', createdAt: 1 },
    'socialOut/bob/scraps/s1': { ownerUid: 'alice' },
    'scraps/alice/sC': { authorUid: 'carol', authorName: 'carol', text: 'meu', createdAt: 1 },
    'scraps/alice/sD': { authorUid: 'dave', authorName: 'dave', text: 'do Dave', createdAt: 1 },
    'testimonialsApproved/dave/bob': {
      authorName: 'bob',
      text: 'aprovado no Dave',
      createdAt: 1,
      updatedAt: 1,
      approvedAt: 1,
    },
    'scraps/alice/sF': { authorUid: 'frank', authorName: 'frank', text: 'velho', createdAt: 1 },
    'testimonialsPending/alice/bob': { authorName: 'bob', text: 'pendente', createdAt: 1, updatedAt: 1 },
    'testimonialsApproved/alice/bob': {
      authorName: 'bob',
      text: 'aprovado',
      createdAt: 1,
      updatedAt: 1,
      approvedAt: 1,
    },
    'posts/alice/p1': {
      text: 'Praia',
      photo: { width: 4, height: 3 },
      createdAt: 1,
      likeCount: 0,
      commentCount: 1,
    },
    'postPreviews/alice/p1': { image: PREVIEW, createdAt: 1 },
    'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'bob', text: 'feio', createdAt: 1 },
  });
}

/** W9 (write-sets): the block and the 6 lines that clean contacts and requests. */
const w9 = (me: string, other: string) => ({
  [`blocks/${me}/${other}`]: { name: other, email: emailOf(other), createdAt: NOW },
  [`contacts/${me}/${other}`]: null,
  [`contacts/${other}/${me}`]: null,
  [`contactRequests/${me}/${other}`]: null,
  [`sentRequests/${other}/${me}`]: null,
  [`contactRequests/${other}/${me}`]: null,
  [`sentRequests/${me}/${other}`]: null,
});

/** W48 as the app builds it (src/lib/reports.ts), with the W9 unless `isBlocked`. */
const w48 = (
  reporter: string,
  target: ReportTarget,
  {
    reportId = 'r1',
    reason = 'spam' as ReportReason,
    preview,
    isBlocked = false,
  }: { reportId?: string; reason?: ReportReason; preview?: string; isBlocked?: boolean } = {},
) => ({
  ...(isBlocked ? {} : w9(reporter, target.authorUid)),
  ...buildReportWrite({ reporterUid: reporter, reportId, target, reason, preview, timestamp: NOW }),
});

const bobScrap: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'bob',
  authorName: 'bob',
  ownerUid: 'alice',
  contentId: 's1',
  text: 'oi Alice',
};
const alicePost: ReportTarget = {
  contentType: 'post',
  authorUid: 'alice',
  authorName: 'alice',
  ownerUid: 'alice',
  contentId: 'p1',
  text: 'Praia',
  hasPhoto: true,
};
const bobTestimonial = (text: string): ReportTarget => ({
  contentType: 'testimonial',
  authorUid: 'bob',
  authorName: 'bob',
  ownerUid: 'alice',
  contentId: 'bob',
  text,
});
const bobComment: ReportTarget = {
  contentType: 'comment',
  authorUid: 'bob',
  authorName: 'bob',
  ownerUid: 'alice',
  contentId: 'c1',
  postId: 'p1',
  text: 'feio',
};
const frankScrap: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'frank',
  authorName: 'frank',
  ownerUid: 'alice',
  contentId: 'sF',
  text: 'velho',
};

const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const withChange = (changes: Record<string, unknown>, path: string, value: unknown) => ({
  ...changes,
  [path]: value,
});

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-teams' });
  const rules = readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8');
  const response = await fetch(`http://${EMULATOR_HOST}/.settings/rules.json?ns=${NAMESPACE}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: rules,
  });
  assert.equal(response.ok, true, `failed to load database.rules.json: ${await response.text()}`);
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().set(null);
  });
  await seedWorld();
});

describe('W48: report (allowed)', () => {
  it('should accept Carol reporting Bob’s scrap on Alice’s profile together with the block (W9)', async () => {
    await assertSucceeds(write('carol', w48('carol', bobScrap)));
    assert.deepEqual(Object.keys((await readRaw('reports/bob/r1')) as object).sort(), [
      'contentType',
      'createdAt',
      'reason',
    ]);
    assert.ok(await readRaw('blocks/carol/bob'));
  });

  it('should accept Bob reporting Alice’s post with the copy of the text and of the ~55 k preview (V15)', async () => {
    await assertSucceeds(write('bob', w48('bob', alicePost, { preview: PREVIEW })));
    assert.equal(((await readRaw('reportCopies/alice/r1')) as { preview: string }).preview, PREVIEW);
    assert.equal(await readRaw('contacts/alice/bob'), null);
  });

  it('should accept Alice reporting Bob’s pending testimonial on her profile', async () => {
    await assertSucceeds(write('alice', w48('alice', bobTestimonial('pendente'))));
  });

  it('should accept Carol reporting Bob’s approved testimonial on Alice’s profile', async () => {
    await assertSucceeds(write('carol', w48('carol', bobTestimonial('aprovado'))));
  });

  it('should accept Alice reporting Bob’s comment on her post', async () => {
    await assertSucceeds(write('alice', w48('alice', bobComment, { reason: 'harassment' })));
    assert.equal(((await readRaw('reportCopies/bob/r1')) as { postId: string }).postId, 'p1');
  });

  it('should accept Carol reporting Bob’s testimonials on Alice and on Dave (different keys)', async () => {
    await assertSucceeds(write('carol', w48('carol', bobTestimonial('aprovado'))));
    await assertSucceeds(
      write(
        'carol',
        w48('carol', { ...bobTestimonial('aprovado no Dave'), ownerUid: 'dave' }, { reportId: 'r2', isBlocked: true }),
      ),
    );
    assert.ok(await readRaw('socialOut/carol/reports/testimonial_alice_bob'));
    assert.ok(await readRaw('socialOut/carol/reports/testimonial_dave_bob'));
  });

  it('should accept the report without the W9 when the author is already blocked (Alice → Frank)', async () => {
    await assertSucceeds(write('alice', w48('alice', frankScrap, { isBlocked: true })));
  });
});

describe('W48: report (denied)', () => {
  it('should deny a report without the block', async () => {
    await assertFails(write('carol', w48('carol', bobScrap, { isBlocked: true })));
  });

  it('should deny a second report of the same content', async () => {
    await assertSucceeds(write('carol', w48('carol', bobScrap)));
    await assertFails(write('carol', w48('carol', bobScrap, { reportId: 'r2', isBlocked: true })));
  });

  it('should deny reporting my own content', async () => {
    await assertFails(
      write('carol', w48('carol', { ...bobScrap, authorUid: 'carol', contentId: 'sC', text: 'meu' })),
    );
  });

  it('should deny reporting content that does not exist', async () => {
    await assertFails(write('carol', w48('carol', { ...bobScrap, contentId: 'nope' })));
  });

  it('should deny a $authorUid that is not the real author', async () => {
    await assertFails(write('carol', w48('carol', { ...bobScrap, authorUid: 'dave' })));
  });

  it('should deny Eve (not Alice’s contact) reporting a scrap on Alice’s profile', async () => {
    await assertFails(write('eve', w48('eve', bobScrap)));
  });

  it('should deny Carol reporting a pending testimonial she cannot see', async () => {
    await seed({ 'testimonialsApproved/alice/bob': null });
    await assertFails(write('carol', w48('carol', bobTestimonial('pendente'))));
  });

  it('should deny a copy with a different text or a different preview', async () => {
    await assertFails(write('carol', w48('carol', { ...bobScrap, text: 'inventado' })));
    await assertFails(write('bob', w48('bob', alicePost, { preview: `${PREVIEW.slice(0, -1)}B` })));
  });

  it('should deny a post with a photo reported without the preview', async () => {
    await assertFails(write('bob', w48('bob', alicePost)));
  });

  it('should deny a comment report with an empty or missing postId', async () => {
    await assertFails(write('alice', w48('alice', { ...bobComment, postId: '' })));
    const { postId: _postId, ...withoutPostId } = bobComment;
    await assertFails(write('alice', w48('alice', withoutPostId)));
  });

  it('should deny a socialOut entry whose authorUid differs from the copy’s', async () => {
    const daveScrap: ReportTarget = { ...bobScrap, authorUid: 'dave', authorName: 'dave', contentId: 'sD', text: 'do Dave' };
    const both = { ...w48('carol', bobScrap), ...w48('carol', daveScrap) };
    await assertSucceeds(write('carol', both));
    await seed({ blocks: null, 'reports/bob': null, 'reports/dave': null, reportCopies: null, 'socialOut/carol': null });
    await seed({ ...mutualContacts('dave', 'carol') });
    await assertFails(
      write('carol', withChange(both, 'socialOut/carol/reports/scrap_alice_s1', { authorUid: 'dave', reportId: 'r1' })),
    );
  });

  it('should deny a copy without text for a scrap', async () => {
    const { text: _text, ...withoutText } = bobScrap;
    await assertFails(write('carol', w48('carol', withoutText)));
  });

  it('should deny a copy without the record, a record without the copy and an entry alone', async () => {
    const full = w48('carol', bobScrap);
    await assertFails(write('carol', without(full, 'reports/bob/r1')));
    await assertFails(write('carol', without(full, 'reportCopies/bob/r1')));
    await assertFails(write('carol', without(full, 'reports/bob/r1', 'reportCopies/bob/r1')));
    await assertFails(write('carol', without(full, 'socialOut/carol/reports/scrap_alice_s1')));
  });

  it('should deny a reason or a content type outside the list', async () => {
    const full = w48('carol', bobScrap);
    await assertFails(
      write('carol', withChange(full, 'reports/bob/r1', { contentType: 'scrap', reason: 'boring', createdAt: NOW })),
    );
    await assertFails(
      write('carol', withChange(full, 'reports/bob/r1', { contentType: 'message', reason: 'spam', createdAt: NOW })),
    );
  });

  it('should deny a postId on a content that is not a comment', async () => {
    const full = w48('carol', bobScrap);
    await assertFails(
      write(
        'carol',
        withChange(full, 'reportCopies/bob/r1', {
          ...(full['reportCopies/bob/r1'] as object),
          postId: 'p1',
        }),
      ),
    );
  });

  it('should deny a createdAt from the client', async () => {
    const full = w48('carol', bobScrap);
    await assertFails(
      write('carol', withChange(full, 'reports/bob/r1', { contentType: 'scrap', reason: 'spam', createdAt: Date.now() })),
    );
  });

  it('should deny a reporterUid that is not me', async () => {
    const full = w48('carol', bobScrap);
    await assertFails(
      write(
        'carol',
        withChange(full, 'reportCopies/bob/r1', {
          ...(full['reportCopies/bob/r1'] as object),
          reporterUid: 'alice',
        }),
      ),
    );
  });

  for (const field of ['reporterUid', 'contentId', 'ownerUid', 'text']) {
    it(`should deny ${field} written in reports (only in reportCopies)`, async () => {
      const full = w48('carol', bobScrap);
      await assertFails(
        write(
          'carol',
          withChange(full, 'reports/bob/r1', {
            contentType: 'scrap',
            reason: 'spam',
            createdAt: NOW,
            [field]: 'x',
          }),
        ),
      );
    });
  }
});

describe('Already reported (Q-SOC-11 = A)', () => {
  beforeEach(async () => {
    await assertSucceeds(write('carol', w48('carol', bobScrap)));
    await assertSucceeds(db('carol').ref('blocks/carol/bob').remove());
  });

  it('should accept the W9 alone after an earlier report and an unblock, keeping the old entry and copy', async () => {
    const entryBefore = await readRaw('socialOut/carol/reports/scrap_alice_s1');
    const copyBefore = await readRaw('reportCopies/bob/r1');
    await assertSucceeds(write('carol', w9('carol', 'bob')));
    assert.ok(await readRaw('blocks/carol/bob'));
    assert.deepEqual(await readRaw('socialOut/carol/reports/scrap_alice_s1'), entryBefore);
    assert.deepEqual(await readRaw('reportCopies/bob/r1'), copyBefore);
  });

  it('should deny the W9 together with a new report of the same content', async () => {
    await assertFails(write('carol', w48('carol', bobScrap, { reportId: 'r2' })));
  });
});

describe('Nobody reads or changes a report from the app', () => {
  beforeEach(async () => {
    await assertSucceeds(write('carol', w48('carol', bobScrap)));
  });

  for (const reader of ['alice', 'bob', 'carol', 'eve']) {
    it(`should deny ${reader} reading reports and reportCopies at any level`, async () => {
      await assertFails(db(reader).ref('reports').get());
      await assertFails(db(reader).ref('reports/bob').get());
      await assertFails(db(reader).ref('reports/bob/r1').get());
      await assertFails(db(reader).ref('reportCopies/bob/r1').get());
    });
  }

  it('should let Carol read only her own socialOut entry', async () => {
    await assertSucceeds(db('carol').ref('socialOut/carol/reports').get());
    await assertFails(db('bob').ref('socialOut/carol/reports').get());
  });

  for (const writer of ['bob', 'carol', 'dave']) {
    it(`should deny ${writer} changing or deleting reports/bob/r1`, async () => {
      await assertFails(db(writer).ref('reports/bob/r1').remove());
      await assertFails(db(writer).ref('reports/bob/r1/reason').set('other'));
    });
  }

  it('should deny deleting reports/bob/r1 even with the marker', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(db('bob').ref('reports/bob').remove());
    await assertFails(db('bob').ref('reports/bob/r1').remove());
  });

  it('should deny deleting reportCopies/bob/r1 or reportCopies/bob without the marker', async () => {
    await assertFails(db('bob').ref('reportCopies/bob').remove());
    await assertFails(db('bob').ref('reportCopies/bob/r1').remove());
    await assertFails(db('carol').ref('reportCopies/bob/r1').remove());
  });

  it('should deny Carol deleting her socialOut entry without the marker', async () => {
    await assertFails(db('carol').ref('socialOut/carol/reports/scrap_alice_s1').remove());
  });
});

describe('W30 and the reports (Q-SOC-1 = C)', () => {
  const bobW30 = () =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenScraps: [{ scrapId: 's1', ownerUid: 'alice' }],
      timestamp: NOW,
    });
  const carolW30 = () =>
    buildAccountDeletionUpdate({
      myUid: 'carol',
      myEmail: emailOf('carol'),
      contactUids: ['alice'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      myReports: [{ contentKey: 'scrap_alice_s1', authorUid: 'bob', reportId: 'r1' }],
      timestamp: NOW,
    });
  const daveW30 = () =>
    buildAccountDeletionUpdate({
      myUid: 'dave',
      myEmail: emailOf('dave'),
      contactUids: [],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      timestamp: NOW,
    });
  const RECORD = { contentType: 'scrap', reason: 'spam' };

  beforeEach(async () => {
    await assertSucceeds(write('carol', w48('carol', bobScrap)));
  });

  it('should accept Bob’s W30 (reported) deleting reportCopies/bob whole and keep only type, reason and date', async () => {
    await assertSucceeds(write('bob', bobW30()));
    assert.equal(await readRaw('reportCopies/bob'), null);
    const record = (await readRaw('reports/bob/r1')) as Record<string, unknown>;
    assert.deepEqual(Object.keys(record).sort(), ['contentType', 'createdAt', 'reason']);
    assert.equal(record.reason, RECORD.reason);
  });

  it('should deny Bob’s W30 keeping reportCopies/bob', async () => {
    await assertFails(write('bob', without(bobW30(), 'reportCopies/bob')));
  });

  it('should deny Bob’s W30 deleting reports/bob too', async () => {
    await assertFails(write('bob', withChange(bobW30(), 'reports/bob', null)));
  });

  it('should accept Carol’s W30 (reporter) deleting her copy and her entry; the record stays', async () => {
    await assertSucceeds(write('carol', carolW30()));
    assert.equal(await readRaw('reportCopies/bob/r1'), null);
    assert.equal(await readRaw('socialOut/carol'), null);
    assert.deepEqual(Object.keys((await readRaw('reports/bob/r1')) as object).sort(), [
      'contentType',
      'createdAt',
      'reason',
    ]);
  });

  it('should deny Carol’s W30 with only the socialOut entry (copy kept)', async () => {
    await assertFails(write('carol', without(carolW30(), 'reportCopies/bob/r1')));
  });

  it('should deny Carol’s W30 keeping the socialOut entry', async () => {
    await assertFails(write('carol', without(carolW30(), 'socialOut/carol/reports/scrap_alice_s1')));
  });

  it('should deny Dave (marked, not the reporter) deleting Carol’s copy', async () => {
    await assertFails(write('dave', withChange(daveW30(), 'reportCopies/bob/r1', null)));
    await assertSucceeds(write('dave', daveW30()));
  });

  it('should accept Carol’s W30 after Bob’s W30 (null on a copy that no longer exists)', async () => {
    await assertSucceeds(write('bob', bobW30()));
    await assertSucceeds(write('carol', carolW30()));
    assert.ok(await readRaw('reports/bob/r1'));
  });

  it('should deny a new report of the same content by Carol after Bob’s W30', async () => {
    await assertSucceeds(write('bob', bobW30()));
    await assertFails(write('carol', w48('carol', bobScrap, { reportId: 'r2', isBlocked: true })));
  });

  it('should deny Bob writing a report after his marker exists', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(write('bob', w48('bob', alicePost, { preview: PREVIEW })));
  });
});
