// STEP-SOC-01 (DM-15, W32): `socialProfiles` — rich profile read by the owner
// and mutual contacts without a block (BR-SOC-001), field limits (BR-SOC-002)
// and the W30 marker that requires the rich profile gone (BR-SOC-014).
// rules-tests.md §13.1, rules-design §31. Own emulator namespace, same
// database.rules.json. Runs ONLY on the emulator:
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

const NOW = { '.sv': 'timestamp' };

const NAMESPACE = 'demo-teams-social-profile';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

let env: RulesTestEnvironment;

/** Every account signs in as `{uid}@x.com` (the marker `.validate` uses `auth.token.email`). */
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

const ALICE_PROFILE = {
  aboutMe: 'Designer em São Paulo.',
  mood: 'Contando os dias',
  interests: 'Fotografia',
  updatedAt: 1,
};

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
    'socialProfiles/alice': ALICE_PROFILE,
  });
}

const readAliceProfile = (reader: ReturnType<typeof db>) => reader.ref('socialProfiles/alice').get();
const writeAliceProfile = (value: unknown, writer = db('alice')) =>
  writer.ref('socialProfiles/alice').set(value);
const textOf = (length: number) => 'a'.repeat(length);

/** True when the open listener of `reader` is cancelled by the rules after `change`. */
async function isListenerCancelledAfter(reader: string, path: string, change: () => Promise<unknown>) {
  const errors: Error[] = [];
  const reference = db(reader).ref(path);
  await new Promise<void>(resolve => {
    reference.on(
      'value',
      () => resolve(),
      (error: Error) => errors.push(error),
    );
  });
  await change();
  await new Promise(resolve => setTimeout(resolve, 500));
  reference.off();
  return errors.length === 1;
}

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

describe('W32: Alice saves her rich profile (BR-SOC-002)', () => {
  it('should accept the three fields at their limits', async () => {
    await assertSucceeds(
      writeAliceProfile({ aboutMe: textOf(500), mood: textOf(60), interests: textOf(200), updatedAt: NOW }),
    );
  });

  it('should accept only updatedAt (every field empty)', async () => {
    await assertSucceeds(writeAliceProfile({ updatedAt: NOW }));
  });

  it('should accept text with emojis and inner line breaks', async () => {
    await assertSucceeds(writeAliceProfile({ aboutMe: 'Oi 😀\nTudo bem?', updatedAt: NOW }));
  });

  it('should let Alice delete the whole node', async () => {
    await assertSucceeds(writeAliceProfile(null));
  });

  for (const [field, limit] of [
    ['aboutMe', 500],
    ['mood', 60],
    ['interests', 200],
  ] as const) {
    it(`should deny ${field} with ${limit + 1} characters`, async () => {
      await assertFails(writeAliceProfile({ [field]: textOf(limit + 1), updatedAt: NOW }));
    });

    it(`should deny an empty ${field}`, async () => {
      await assertFails(writeAliceProfile({ [field]: '', updatedAt: NOW }));
    });

    it(`should deny ${field} with a space at the start or at the end`, async () => {
      await assertFails(writeAliceProfile({ [field]: ' oi', updatedAt: NOW }));
      await assertFails(writeAliceProfile({ [field]: 'oi ', updatedAt: NOW }));
    });

    it(`should deny ${field} that is not a string`, async () => {
      await assertFails(writeAliceProfile({ [field]: 42, updatedAt: NOW }));
    });
  }

  it('should deny a profile without updatedAt', async () => {
    await assertFails(writeAliceProfile({ mood: 'Feliz' }));
  });

  it('should deny an updatedAt from the client clock', async () => {
    await assertFails(writeAliceProfile({ mood: 'Feliz', updatedAt: Date.now() }));
  });

  it('should deny an extra field', async () => {
    await assertFails(writeAliceProfile({ mood: 'Feliz', city: 'SP', updatedAt: NOW }));
  });

  it('should deny Bob (contact) and Eve (stranger) writing Alice’s profile', async () => {
    await assertFails(writeAliceProfile({ mood: 'Hackeado', updatedAt: NOW }, db('bob')));
    await assertFails(writeAliceProfile({ mood: 'Hackeado', updatedAt: NOW }, db('eve')));
  });

  it('should deny Alice writing with her own deletion marker', async () => {
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(writeAliceProfile({ mood: 'Feliz', updatedAt: NOW }));
  });
});

describe('read matrix (BR-SOC-001)', () => {
  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} read Alice’s rich profile`, async () => {
      const snapshot = await assertSucceeds(readAliceProfile(db(reader)));
      assert.equal(snapshot.val().mood, ALICE_PROFILE.mood);
    });
  }

  for (const [reader, why] of [
    ['dave', 'pending request'],
    ['eve', 'not a contact'],
    ['frank', 'Alice blocked him'],
    ['erin', 'she blocked Alice'],
    ['gina', 'deletion marker'],
  ]) {
    it(`should deny ${reader} (${why})`, async () => {
      await assertFails(readAliceProfile(db(reader)));
    });
  }

  it('should let Dave (pending request) still read only the public profile (BR-PRF-005)', async () => {
    await assertSucceeds(db('dave').ref('publicProfiles/alice').get());
    await assertFails(readAliceProfile(db('dave')));
  });

  it('should deny an anonymous reader', async () => {
    await assertFails(readAliceProfile(anonymousDb()));
  });

  it('should deny ex-Bob after W8 (contact removed)', async () => {
    await assertSucceeds(db('alice').ref().update({ 'contacts/alice/bob': null, 'contacts/bob/alice': null }));
    await assertFails(readAliceProfile(db('bob')));
  });

  it('should deny Bob when the contact exists on one side only', async () => {
    await seed({ 'contacts/alice/bob': null });
    await assertFails(readAliceProfile(db('bob')));
  });

  it('should deny Bob when a block was seeded next to the contact, in either direction', async () => {
    await seed({ 'blocks/alice/bob': entry('bob') });
    await assertFails(readAliceProfile(db('bob')));
    await seed({ 'blocks/alice/bob': null, 'blocks/bob/alice': entry('alice') });
    await assertFails(readAliceProfile(db('bob')));
  });

  it('should deny Alice reading her own profile with her own marker', async () => {
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(readAliceProfile(db('alice')));
  });

  it('should deny Bob reading with his own marker', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(readAliceProfile(db('bob')));
  });

  it('should let Bob read an absent profile (nothing filled yet)', async () => {
    await seed({ 'socialProfiles/alice': null });
    const snapshot = await assertSucceeds(readAliceProfile(db('bob')));
    assert.equal(snapshot.exists(), false);
  });

  it('should cancel Bob’s open listener when Alice removes him (W8, V5/V10)', async () => {
    const cancelled = await isListenerCancelledAfter('bob', 'socialProfiles/alice', () =>
      db('alice').ref().update({ 'contacts/alice/bob': null, 'contacts/bob/alice': null }),
    );
    assert.equal(cancelled, true);
  });

  it('should cancel Bob’s open listener when Alice blocks him (W9, V5/V10)', async () => {
    const cancelled = await isListenerCancelledAfter('bob', 'socialProfiles/alice', () =>
      db('alice').ref().update({
        'blocks/alice/bob': { name: 'bob', email: emailOf('bob'), createdAt: NOW },
        'contacts/alice/bob': null,
        'contacts/bob/alice': null,
        'contactRequests/alice/bob': null,
        'sentRequests/bob/alice': null,
        'contactRequests/bob/alice': null,
        'sentRequests/alice/bob': null,
      }),
    );
    assert.equal(cancelled, true);
  });

  it('should keep Carol’s listener open when Alice removes Bob (control)', async () => {
    const cancelled = await isListenerCancelledAfter('carol', 'socialProfiles/alice', () =>
      db('alice').ref().update({ 'contacts/alice/bob': null, 'contacts/bob/alice': null }),
    );
    assert.equal(cancelled, false);
  });
});

describe('W30 with a rich profile (BR-SOC-014)', () => {
  /** The W30 the app builds for this world (src/lib/account-deletion.ts). */
  const aliceW30 = () =>
    buildAccountDeletionUpdate({
      myUid: 'alice',
      myEmail: emailOf('alice'),
      contactUids: ['bob', 'carol'],
      receivedFromUids: ['dave'],
      sentToUids: [],
      chatIds: [],
      groups: [],
      timestamp: NOW,
    });

  it('should delete the rich profile together with the marker', async () => {
    const changes = aliceW30();
    assert.equal(changes['socialProfiles/alice'], null);
    await assertSucceeds(db('alice').ref().update(changes));
    assert.ok(await readRaw('deletedUsers/alice'));
    assert.equal(await readRaw('socialProfiles/alice'), null);
  });

  it('should deny the marker when the rich profile is left behind', async () => {
    const changes = aliceW30();
    delete changes['socialProfiles/alice'];
    await assertFails(db('alice').ref().update(changes));
  });

  it('should accept the W30 of an account that never filled the rich profile', async () => {
    await seed({ 'socialProfiles/alice': null });
    await assertSucceeds(db('alice').ref().update(aliceW30()));
  });

  it('should deny Alice recreating the rich profile after the W30', async () => {
    await assertSucceeds(db('alice').ref().update(aliceW30()));
    await assertFails(writeAliceProfile({ mood: 'De volta', updatedAt: NOW }));
  });
});
