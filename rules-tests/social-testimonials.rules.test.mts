// STEP-SOC-03 (DM-15, W35–W37): `testimonialsPending`, `testimonialsApproved`
// and `socialOut/{uid}/testimonials` — one per author per profile, only the
// owner approves (same text and updatedAt), pending read only by owner and
// author, editing an approved one goes back to pending with `wasApproved`,
// and the W30 marker that requires both lists gone (BR-SOC-004, BR-SOC-014).
// rules-tests.md §13.3, rules-design §33. Runs ONLY on the emulator:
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
const { buildTestimonialApproval, buildTestimonialDeletion, buildTestimonialWrite } = await import(
  '../src/lib/testimonials.ts'
);

const NOW = { '.sv': 'timestamp' };

const NAMESPACE = 'demo-teams-social-testimonials';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

let env: RulesTestEnvironment;

const emailOf = (uid: string) => `${uid}@x.com`;
const emailKeyOf = (uid: string) => `${uid}@x,com`;
const db = (uid: string) => env.authenticatedContext(uid, { email: emailOf(uid) }).database(DB_URL);
const anonymousDb = () => env.unauthenticatedContext().database(DB_URL);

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
const removeContact = (first: string, second: string) => ({
  [`contacts/${first}/${second}`]: null,
  [`contacts/${second}/${first}`]: null,
});

/** A pending testimonial as stored (Bob → Alice by default). */
const PENDING = { authorName: 'bob', text: 'Ótima amiga', createdAt: 100, updatedAt: 200 };
const APPROVED = { ...PENDING, approvedAt: 300 };
const pendingOf = (author: string, owner: string, extra: Record<string, unknown> = {}) => ({
  [`testimonialsPending/${owner}/${author}`]: { ...PENDING, authorName: author, ...extra },
  [`socialOut/${author}/testimonials/${owner}`]: true,
});
const approvedOf = (author: string, owner: string) => ({
  [`testimonialsApproved/${owner}/${author}`]: { ...APPROVED, authorName: author },
  [`socialOut/${author}/testimonials/${owner}`]: true,
});
/** The pending as the owner sees it on screen (for W36). */
const shownPending = (author = 'bob', extra: Partial<typeof PENDING> = {}) => ({
  authorUid: author,
  ...PENDING,
  authorName: author,
  wasApproved: false,
  ...extra,
});

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave has a pending request with Alice,
 * Alice blocked Frank, Erin blocked Alice, Gina has the deletion marker.
 */
async function seedWorld() {
  await seed({
    ...['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'erin', 'gina'].reduce(
      (all, uid) => ({ ...all, ...account(uid) }),
      {},
    ),
    ...mutualContacts('alice', 'bob'),
    ...mutualContacts('alice', 'carol'),
    'contactRequests/alice/dave': entry('dave'),
    'sentRequests/dave/alice': { email: emailOf('alice'), createdAt: 1 },
    'blocks/alice/frank': entry('frank'),
    'blocks/erin/alice': entry('alice'),
    'deletedUsers/gina': { deletedAt: 5 },
  });
}

/** W35 as the app builds it (src/lib/testimonials.ts). */
type Current = Parameters<typeof buildTestimonialWrite>[0]['current'];
const w35 = (author: string, owner: string, current: Current = { state: 'none' }, text = 'Amiga demais!') =>
  buildTestimonialWrite({ authorUid: author, authorName: author, ownerUid: owner, text, current, timestamp: NOW });
const write = (author: string, changes: Record<string, unknown>) => db(author).ref().update(changes);
const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const pendingPath = (author = 'bob', owner = 'alice') => `testimonialsPending/${owner}/${author}`;
const approvedPath = (author = 'bob', owner = 'alice') => `testimonialsApproved/${owner}/${author}`;
const withPendingField = (changes: Record<string, unknown>, field: string, value: unknown, path = pendingPath()) => ({
  ...changes,
  [path]: { ...(changes[path] as object), [field]: value },
});
const asPendingState = (author = 'bob', extra: Record<string, unknown> = {}): Current => ({
  state: 'pending',
  testimonial: { authorUid: author, ...PENDING, authorName: author, wasApproved: false, ...extra },
});
const asApprovedState = (author = 'bob'): Current => ({
  state: 'approved',
  testimonial: { authorUid: author, ...APPROVED, authorName: author },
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

describe('W35: writing a testimonial', () => {
  it('should accept Bob’s new testimonial for Alice', async () => {
    await assertSucceeds(write('bob', w35('bob', 'alice')));
    const stored = (await readRaw(pendingPath())) as Record<string, unknown>;
    assert.equal(stored.text, 'Amiga demais!');
    assert.equal(stored.wasApproved, undefined);
    assert.equal(await readRaw('socialOut/bob/testimonials/alice'), true);
  });

  it('should deny it without the socialOut entry', async () => {
    await assertFails(write('bob', without(w35('bob', 'alice'), 'socialOut/bob/testimonials/alice')));
  });

  it('should deny a new one while an approved one exists and is not deleted', async () => {
    await seed(approvedOf('bob', 'alice'));
    await assertFails(write('bob', w35('bob', 'alice')));
  });

  it('should deny a text of 0 or 1001 characters', async () => {
    await assertFails(write('bob', withPendingField(w35('bob', 'alice'), 'text', '')));
    await assertFails(write('bob', withPendingField(w35('bob', 'alice'), 'text', 'a'.repeat(1001))));
  });

  it('should accept a text of 1000 characters', async () => {
    await assertSucceeds(write('bob', w35('bob', 'alice', { state: 'none' }, 'a'.repeat(1000))));
  });

  it('should deny a createdAt other than now on a new one and a false authorName', async () => {
    await assertFails(write('bob', withPendingField(w35('bob', 'alice'), 'createdAt', 5)));
    await assertFails(write('bob', withPendingField(w35('bob', 'alice'), 'authorName', 'Outro')));
  });

  it('should accept editing the pending keeping createdAt, and deny changing createdAt', async () => {
    await seed(pendingOf('bob', 'alice'));
    await assertSucceeds(write('bob', w35('bob', 'alice', asPendingState())));
    assert.equal(((await readRaw(pendingPath())) as { createdAt: number }).createdAt, 100);
    await assertFails(write('bob', withPendingField(w35('bob', 'alice', asPendingState()), 'createdAt', 101)));
  });

  it('should accept editing the approved one: back to pending with its createdAt and wasApproved', async () => {
    await seed(approvedOf('bob', 'alice'));
    await assertSucceeds(write('bob', w35('bob', 'alice', asApprovedState())));
    assert.equal(await readRaw(approvedPath()), null);
    const stored = (await readRaw(pendingPath())) as Record<string, unknown>;
    assert.equal(stored.createdAt, 100);
    assert.equal(stored.wasApproved, true);
  });

  it('should deny editing the approved one without wasApproved', async () => {
    await seed(approvedOf('bob', 'alice'));
    const changes = w35('bob', 'alice', asApprovedState());
    const { wasApproved: _ignored, ...pendingWithout } = changes[pendingPath()] as Record<string, unknown>;
    await assertFails(write('bob', { ...changes, [pendingPath()]: pendingWithout }));
  });

  it('should deny wasApproved on a pending that was never approved', async () => {
    await assertFails(write('bob', withPendingField(w35('bob', 'alice'), 'wasApproved', true)));
    await seed(pendingOf('bob', 'alice'));
    await assertFails(write('bob', withPendingField(w35('bob', 'alice', asPendingState()), 'wasApproved', true)));
  });

  it('should keep wasApproved on later edits and deny removing it', async () => {
    await seed(pendingOf('bob', 'alice', { wasApproved: true }));
    await assertSucceeds(write('bob', w35('bob', 'alice', asPendingState('bob', { wasApproved: true }))));
    const changes = w35('bob', 'alice', asPendingState('bob', { wasApproved: true }));
    const { wasApproved: _ignored, ...pendingWithout } = changes[pendingPath()] as Record<string, unknown>;
    await assertFails(write('bob', { ...changes, [pendingPath()]: pendingWithout }));
  });

  it('should deny Alice writing for herself (S-SOC-1)', async () => {
    await assertFails(write('alice', w35('alice', 'alice')));
  });

  for (const author of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${author} writing for Alice`, async () => {
      await assertFails(write(author, w35(author, 'alice')));
    });
  }

  it('should deny ex-Bob writing for Alice', async () => {
    await seed(removeContact('alice', 'bob'));
    await assertFails(write('bob', w35('bob', 'alice')));
  });

  it('should deny Bob writing testimonialsPending/alice/carol', async () => {
    await assertFails(write('bob', { [pendingPath('carol')]: { ...PENDING, authorName: 'bob' } }));
  });
});

describe('W36: approving', () => {
  beforeEach(async () => {
    await seed(pendingOf('bob', 'alice'));
  });

  it('should let Alice approve with the same text and updatedAt', async () => {
    await assertSucceeds(write('alice', buildTestimonialApproval('alice', shownPending(), NOW)));
    assert.equal(await readRaw(pendingPath()), null);
    const stored = (await readRaw(approvedPath())) as Record<string, unknown>;
    assert.equal(stored.text, PENDING.text);
    assert.equal(typeof stored.approvedAt, 'number');
  });

  it('should deny approving with a different text or updatedAt (edited in the middle)', async () => {
    await assertFails(write('alice', buildTestimonialApproval('alice', shownPending('bob', { text: 'antigo' }), NOW)));
    await assertFails(write('alice', buildTestimonialApproval('alice', shownPending('bob', { updatedAt: 150 }), NOW)));
  });

  it('should deny approving a pending that no longer exists', async () => {
    await seed({ [pendingPath()]: null });
    await assertFails(write('alice', buildTestimonialApproval('alice', shownPending(), NOW)));
  });

  it('should deny approving without deleting the pending, and with approvedAt from the client', async () => {
    await assertFails(write('alice', without(buildTestimonialApproval('alice', shownPending(), NOW), pendingPath())));
    const changes = buildTestimonialApproval('alice', shownPending(), NOW);
    await assertFails(
      write('alice', { ...changes, [approvedPath()]: { ...(changes[approvedPath()] as object), approvedAt: 5 } }),
    );
  });

  it('should deny Bob approving his own and Carol approving', async () => {
    await assertFails(write('bob', buildTestimonialApproval('alice', shownPending(), NOW)));
    await assertFails(write('carol', buildTestimonialApproval('alice', shownPending(), NOW)));
  });

  it('should let Alice approve ex-Bob’s pending (S-SOC-11)', async () => {
    await seed(removeContact('alice', 'bob'));
    await assertSucceeds(write('alice', buildTestimonialApproval('alice', shownPending(), NOW)));
  });

  it('should deny Alice approving Frank’s pending (blocked)', async () => {
    await seed(pendingOf('frank', 'alice'));
    await assertFails(write('alice', buildTestimonialApproval('alice', shownPending('frank'), NOW)));
  });

  it('should deny overwriting an approved one', async () => {
    await seed({ [approvedPath('carol')]: { ...APPROVED, authorName: 'carol' }, ...pendingOf('carol', 'alice') });
    await assertFails(write('alice', buildTestimonialApproval('alice', shownPending('carol'), NOW)));
  });
});

describe('W37: deleting', () => {
  it('should let Alice delete a pending or an approved one', async () => {
    await seed({ ...pendingOf('bob', 'alice'), ...approvedOf('carol', 'alice') });
    await assertSucceeds(
      write('alice', buildTestimonialDeletion({ myUid: 'alice', ownerUid: 'alice', authorUid: 'bob' })),
    );
    await assertSucceeds(
      write('alice', buildTestimonialDeletion({ myUid: 'alice', ownerUid: 'alice', authorUid: 'carol' })),
    );
    assert.equal(await readRaw('testimonialsPending/alice'), null);
    assert.equal(await readRaw('testimonialsApproved/alice'), null);
    // Bob's entry stays loose (harmless).
    assert.equal(await readRaw('socialOut/bob/testimonials/alice'), true);
  });

  it('should let Bob (also ex-Bob) delete his own with his socialOut entry', async () => {
    await seed(approvedOf('bob', 'alice'));
    await assertSucceeds(write('bob', buildTestimonialDeletion({ myUid: 'bob', ownerUid: 'alice', authorUid: 'bob' })));
    assert.equal(await readRaw('socialOut/bob'), null);
    await seed({ ...pendingOf('bob', 'alice'), ...removeContact('alice', 'bob') });
    await assertSucceeds(write('bob', buildTestimonialDeletion({ myUid: 'bob', ownerUid: 'alice', authorUid: 'bob' })));
  });

  it('should deny Carol deleting Bob’s testimonial', async () => {
    await seed(pendingOf('bob', 'alice'));
    await assertFails(write('carol', { [pendingPath()]: null }));
  });
});

describe('reads (BR-SOC-001, BR-SOC-004)', () => {
  beforeEach(async () => {
    await seed({ ...pendingOf('bob', 'alice'), ...approvedOf('carol', 'alice') });
  });

  it('should let only Alice list her pending testimonials', async () => {
    await assertSucceeds(db('alice').ref('testimonialsPending/alice').get());
    await assertFails(db('bob').ref('testimonialsPending/alice').get());
    await assertFails(db('carol').ref('testimonialsPending/alice').get());
  });

  it('should let Bob read his own pending by id, but not Carol', async () => {
    await assertSucceeds(db('bob').ref(pendingPath()).get());
    await assertFails(db('carol').ref(pendingPath()).get());
  });

  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} list Alice’s approved testimonials`, async () => {
      await assertSucceeds(db(reader).ref('testimonialsApproved/alice').get());
    });
  }

  for (const reader of ['dave', 'eve', 'frank', 'erin', 'gina']) {
    it(`should deny ${reader} listing Alice’s approved testimonials`, async () => {
      await assertFails(db(reader).ref('testimonialsApproved/alice').get());
    });
  }

  it('should deny an anonymous reader, and let ex-Carol read only her own by id', async () => {
    await assertFails(anonymousDb().ref('testimonialsApproved/alice').get());
    await seed(removeContact('alice', 'carol'));
    await assertFails(db('carol').ref('testimonialsApproved/alice').get());
    await assertSucceeds(db('carol').ref(approvedPath('carol')).get());
  });
});

describe('socialOut/bob/testimonials', () => {
  it('should deny deleting the entry while the testimonial exists, and accept it without', async () => {
    await seed(pendingOf('bob', 'alice'));
    await assertFails(db('bob').ref('socialOut/bob/testimonials/alice').remove());
    await seed({ [pendingPath()]: null });
    await assertSucceeds(db('bob').ref('socialOut/bob/testimonials/alice').remove());
  });

  it('should deny an entry without the testimonial and a value other than true', async () => {
    await assertFails(db('bob').ref('socialOut/bob/testimonials/alice').set(true));
    await seed({ [pendingPath()]: PENDING });
    await assertFails(db('bob').ref('socialOut/bob/testimonials/alice').set('alice'));
  });
});

describe('W30 with testimonials (BR-SOC-014)', () => {
  /** Bob's W30: his testimonial on Alice's profile and Carol's on his. */
  const bobW30 = (testimonialOwnerUids = ['alice']) =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice', 'carol'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      testimonialOwnerUids,
      timestamp: NOW,
    });

  beforeEach(async () => {
    await seed({
      ...mutualContacts('bob', 'carol'),
      ...approvedOf('bob', 'alice'),
      ...pendingOf('carol', 'bob'),
      ...approvedOf('alice', 'bob'),
    });
  });

  it('should delete received and written testimonials and the socialOut entry with the marker', async () => {
    await assertSucceeds(db('bob').ref().update(bobW30()));
    assert.ok(await readRaw('deletedUsers/bob'));
    for (const path of [approvedPath(), 'testimonialsPending/bob', 'socialOut/bob']) {
      assert.equal(await readRaw(path), null, path);
    }
  });

  it('should deny W30 that leaves Bob’s testimonial on Alice’s profile', async () => {
    await assertFails(db('bob').ref().update(without(bobW30(), approvedPath())));
  });

  it('should deny W30 that leaves the received lists', async () => {
    for (const path of ['testimonialsPending/bob', 'testimonialsApproved/bob']) {
      await assertFails(db('bob').ref().update(without(bobW30(), path)), path);
    }
  });

  it('should accept a written testimonial Alice already deleted (loose entry)', async () => {
    await seed({ [approvedPath()]: null });
    await assertSucceeds(db('bob').ref().update(bobW30()));
    assert.equal(await readRaw('socialOut/bob'), null);
  });
});
