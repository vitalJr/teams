// STEP-SOC-08 (DM-15, W44–W47, A42): `visitSettings`, `visits` and
// `socialOut/{uid}/visits` — a visit is written only when visitor AND owner
// share (reciprocal), only by the visitor for themself, only between
// contacts without a block, at most once per hour; only the owner reads the
// list (and only while sharing); turning off deletes the visits made and
// received in the same operation; W30 removes everything (BR-SOC-014), and
// the deletion-marker branch only holds in the write that creates the marker.
// rules-tests.md §13.8, rules-design §38.1. Runs ONLY on the emulator:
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
const { buildShareVisitsWrite, buildStopSharingWrite, buildVisitWrite, buildVisitorsCleanup } = await import(
  '../src/lib/visits.ts'
);

const NOW = { '.sv': 'timestamp' };
const MINUTE = 60000;

const NAMESPACE = 'demo-teams-social-visits';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

let env: RulesTestEnvironment;

const emailOf = (uid: string) => `${uid}@x.com`;
const emailKeyOf = (uid: string) => `${uid}@x,com`;
const db = (uid: string) => env.authenticatedContext(uid, { email: emailOf(uid) }).database(DB_URL);
const anonymousDb = () => env.unauthenticatedContext().database(DB_URL);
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
const sharing = (uid: string, shareVisits = true) => ({
  [`visitSettings/${uid}`]: { shareVisits, updatedAt: 1 },
});
/** A visit that already exists, with its socialOut entry. */
const seededVisit = (owner: string, visitor: string, visitedAt = 1) => ({
  [`visits/${owner}/${visitor}`]: { visitedAt },
  [`socialOut/${visitor}/visits/${owner}`]: true,
});

const EVERYONE = ['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'erin', 'gina'];

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave has a pending request with Alice.
 * Frank and Erin are Alice's contacts too, so the block is what denies:
 * Alice blocked Frank, Erin blocked Alice. Gina has the deletion marker.
 * Everybody shares visits, so the relation (or the setting under test) is
 * what denies.
 */
async function seedWorld() {
  await seed({
    ...EVERYONE.reduce((all, uid) => ({ ...all, ...account(uid), ...sharing(uid) }), {}),
    ...mutualContacts('alice', 'bob'),
    ...mutualContacts('alice', 'carol'),
    ...mutualContacts('alice', 'frank'),
    ...mutualContacts('alice', 'erin'),
    ...mutualContacts('alice', 'gina'),
    'contactRequests/alice/dave': entry('dave'),
    'sentRequests/dave/alice': { email: emailOf('alice'), createdAt: 1 },
    'blocks/alice/frank': entry('frank'),
    'blocks/erin/alice': entry('alice'),
    'deletedUsers/gina': { deletedAt: 5 },
  });
}

/** W44 as the app builds it (src/lib/visits.ts). */
const w44 = (visitor: string, owner = 'alice') =>
  buildVisitWrite({ visitorUid: visitor, ownerUid: owner, timestamp: NOW });
const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};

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

describe('W44: record a visit (reciprocal)', () => {
  it('should accept Bob visiting Alice when both share', async () => {
    await assertSucceeds(write('bob', w44('bob')));
    assert.equal(await readRaw('socialOut/bob/visits/alice'), true);
    assert.equal(typeof ((await readRaw('visits/alice/bob')) as { visitedAt: number }).visitedAt, 'number');
  });

  it('should deny when only Bob shares', async () => {
    await seed(sharing('alice', false));
    await assertFails(write('bob', w44('bob')));
  });

  it('should deny when only Alice shares', async () => {
    await seed(sharing('bob', false));
    await assertFails(write('bob', w44('bob')));
  });

  it('should deny when nobody shares, or the settings are missing (opt-in)', async () => {
    await seed({ ...sharing('alice', false), ...sharing('bob', false) });
    await assertFails(write('bob', w44('bob')));
    await seed({ 'visitSettings/alice': null, 'visitSettings/bob': null });
    await assertFails(write('bob', w44('bob')));
  });

  it('should deny without the socialOut entry', async () => {
    await assertFails(write('bob', without(w44('bob'), 'socialOut/bob/visits/alice')));
  });

  it('should deny a socialOut entry that is not true', async () => {
    await assertFails(write('bob', { ...w44('bob'), 'socialOut/bob/visits/alice': 'yes' }));
  });

  it('should deny a visitedAt from the client and an extra field', async () => {
    await assertFails(write('bob', { ...w44('bob'), 'visits/alice/bob': { visitedAt: Date.now() } }));
    await assertFails(write('bob', { ...w44('bob'), 'visits/alice/bob': { visitedAt: NOW, device: 'x' } }));
  });

  it('should deny the socialOut entry alone, without the visit', async () => {
    await assertFails(write('bob', { 'socialOut/bob/visits/alice': true }));
  });

  it('should deny a new visit 59 minutes later (the first time stays)', async () => {
    await seed(seededVisit('alice', 'bob', Date.now() - 59 * MINUTE));
    await assertFails(write('bob', w44('bob')));
  });

  it('should accept a new visit after 60 minutes', async () => {
    await seed(seededVisit('alice', 'bob', Date.now() - 61 * MINUTE));
    await assertSucceeds(write('bob', w44('bob')));
  });

  it('should deny Bob writing a visit for Carol', async () => {
    await assertFails(
      write('bob', { 'visits/alice/carol': { visitedAt: NOW }, 'socialOut/bob/visits/alice': true }),
    );
  });

  it('should deny a visit to my own profile', async () => {
    await assertFails(write('alice', w44('alice', 'alice')));
  });

  for (const visitor of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${visitor} visiting Alice`, async () => {
      await assertFails(write(visitor, w44(visitor)));
    });
  }

  it('should deny ex-Bob (after the contact was removed) visiting Alice', async () => {
    await seed({ 'contacts/alice/bob': null, 'contacts/bob/alice': null });
    await assertFails(write('bob', w44('bob')));
  });

  it('should deny an anonymous visit', async () => {
    await assertFails(anonymousDb().ref().update(w44('bob')));
  });
});

describe('A42: who reads the visits', () => {
  beforeEach(async () => {
    await seed(seededVisit('alice', 'bob'));
  });

  it('should let Alice read her list while she shares', async () => {
    await assertSucceeds(db('alice').ref('visits/alice').orderByChild('visitedAt').limitToLast(20).get());
  });

  it('should deny Alice reading her list when she does not share', async () => {
    await seed(sharing('alice', false));
    await assertFails(db('alice').ref('visits/alice').get());
  });

  it('should deny Bob, Carol and anonymous reading Alice’s list', async () => {
    await assertFails(db('bob').ref('visits/alice').get());
    await assertFails(db('carol').ref('visits/alice').get());
    await assertFails(anonymousDb().ref('visits/alice').get());
  });

  it('should let Bob read his own visit by id, and deny Carol reading it', async () => {
    await assertSucceeds(db('bob').ref('visits/alice/bob').get());
    await assertFails(db('carol').ref('visits/alice/bob').get());
  });
});

describe('deleting visits (W47)', () => {
  beforeEach(async () => {
    await seed({ ...seededVisit('alice', 'bob'), ...seededVisit('alice', 'carol') });
  });

  it('should let Alice delete one visit or the whole list', async () => {
    await assertSucceeds(write('alice', buildVisitorsCleanup('alice', ['bob'])));
    await assertSucceeds(db('alice').ref('visits/alice').remove());
  });

  it('should let Bob delete his own visit with his entry', async () => {
    await assertSucceeds(write('bob', { 'visits/alice/bob': null, 'socialOut/bob/visits/alice': null }));
  });

  it('should deny Carol deleting Bob’s visit', async () => {
    await assertFails(write('carol', { 'visits/alice/bob': null }));
  });

  it('should deny Bob deleting his entry while the visit stays', async () => {
    await assertFails(write('bob', { 'socialOut/bob/visits/alice': null }));
  });

  it('should let Bob drop a loose entry whose visit is gone', async () => {
    await seed({ 'visits/alice/bob': null });
    await assertSucceeds(write('bob', { 'socialOut/bob/visits/alice': null }));
  });
});

describe('visitSettings: W45 and W46', () => {
  const bobStops = (visitedOwnerUids: string[]) =>
    buildStopSharingWrite({ myUid: 'bob', visitedOwnerUids, timestamp: NOW });

  beforeEach(async () => {
    await seed({ ...seededVisit('alice', 'bob'), ...seededVisit('bob', 'alice') });
  });

  it('should accept the complete W46 deleting the visits made and received', async () => {
    await assertSucceeds(write('bob', bobStops(['alice'])));
    assert.equal(await readRaw('visits/bob'), null);
    assert.equal(await readRaw('visits/alice/bob'), null);
    assert.equal(await readRaw('socialOut/bob/visits'), null);
    assert.equal(((await readRaw('visitSettings/bob')) as { shareVisits: boolean }).shareVisits, false);
  });

  it('should deny turning off while keeping my visitors list', async () => {
    await assertFails(write('bob', without(bobStops(['alice']), 'visits/bob')));
  });

  it('should deny turning off while keeping a visit I made on another profile', async () => {
    await assertFails(
      write('bob', without(bobStops(['alice']), 'visits/alice/bob', 'socialOut/bob/visits/alice')),
    );
  });

  it('should deny turning off while keeping a socialOut entry', async () => {
    await assertFails(write('bob', without(bobStops(['alice']), 'socialOut/bob/visits/alice')));
  });

  it('should accept turning on (W45)', async () => {
    await seed({ 'visitSettings/bob': null, 'visits/bob': null, 'visits/alice/bob': null, 'socialOut/bob': null });
    await assertSucceeds(write('bob', buildShareVisitsWrite('bob', NOW)));
  });

  it('should let Alice read her setting and deny Bob reading or writing it', async () => {
    await assertSucceeds(db('alice').ref('visitSettings/alice').get());
    await assertFails(db('bob').ref('visitSettings/alice').get());
    await assertFails(db('bob').ref('visitSettings/alice').set({ shareVisits: true, updatedAt: NOW }));
  });

  it('should deny a non boolean, a client updatedAt and an extra field', async () => {
    await assertFails(db('carol').ref('visitSettings/carol').set({ shareVisits: 'yes', updatedAt: NOW }));
    await assertFails(db('carol').ref('visitSettings/carol').set({ shareVisits: true, updatedAt: Date.now() }));
    await assertFails(db('carol').ref('visitSettings/carol').set({ shareVisits: true, updatedAt: NOW, x: 1 }));
  });

  it('should deny deleting the setting without the marker', async () => {
    await assertFails(db('carol').ref('visitSettings/carol').remove());
  });

  it('should deny a marked account (marker already written) deleting or changing its setting', async () => {
    await assertFails(db('gina').ref('visitSettings/gina').remove());
    await assertFails(write('gina', { 'visitSettings/gina': null, 'deletedUsers/gina': { deletedAt: NOW } }));
    await assertFails(db('gina').ref('visitSettings/gina').set({ shareVisits: false, updatedAt: NOW }));
  });
});

describe('W30 and the visits (BR-SOC-014)', () => {
  const bobW30 = (visitedOwnerUids: string[]) =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      visitedOwnerUids,
      timestamp: NOW,
    });

  beforeEach(async () => {
    await seed({ ...seededVisit('alice', 'bob'), ...seededVisit('bob', 'alice') });
  });

  it('should accept Bob’s W30 deleting his setting, his list and the visits he made', async () => {
    await assertSucceeds(write('bob', bobW30(['alice'])));
    assert.equal(await readRaw('visitSettings/bob'), null);
    assert.equal(await readRaw('visits/bob'), null);
    assert.equal(await readRaw('visits/alice/bob'), null);
    assert.ok(await readRaw('deletedUsers/bob'));
  });

  it('should deny Bob’s W30 without deleting visits/alice/bob', async () => {
    await assertFails(write('bob', without(bobW30(['alice']), 'visits/alice/bob', 'socialOut/bob/visits/alice')));
  });

  it('should deny Bob’s W30 leaving his socialOut visit entry', async () => {
    await assertFails(write('bob', without(bobW30(['alice']), 'socialOut/bob/visits/alice')));
  });

  for (const ownNode of ['visitSettings/bob', 'visits/bob']) {
    it(`should deny the marker when ${ownNode} is left behind`, async () => {
      await assertFails(write('bob', without(bobW30(['alice']), ownNode)));
    });
  }

  it('should deny Bob writing a visit after his marker exists', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 }, 'visits/alice/bob': null, 'socialOut/bob': null });
    await assertFails(write('bob', w44('bob')));
  });
});
