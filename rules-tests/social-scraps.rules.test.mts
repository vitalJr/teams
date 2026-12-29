// STEP-SOC-02 (DM-15, W33/W34): `scraps`, `socialOut/{uid}/scraps` and
// `socialRate/{uid}/scrap` — only a contact writes, never on the own profile,
// 10 s between scraps, delete by owner and author, reads by BR-SOC-001 and the
// W30 marker that requires scraps, socialOut and socialRate gone (BR-SOC-014).
// rules-tests.md §13.2, rules-design §32. Runs ONLY on the emulator:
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
const { buildScrapWrite, buildScrapDeletion } = await import('../src/lib/scraps.ts');

const NOW = { '.sv': 'timestamp' };

const NAMESPACE = 'demo-teams-social-scraps';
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

/** A scrap Bob already wrote on Alice's profile, with its socialOut entry. */
const SEEDED_SCRAP = 's-seeded';
const seededScrap = (author = 'bob', owner = 'alice', id = SEEDED_SCRAP) => ({
  [`scraps/${owner}/${id}`]: { authorUid: author, authorName: author, text: 'Oi', createdAt: 1 },
  [`socialOut/${author}/scraps/${id}`]: { ownerUid: owner },
});

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave has a pending request with Alice,
 * Alice blocked Frank, Erin blocked Alice, Gina has the deletion marker
 * (with a leftover contact entry on Bob's side).
 */
async function seedWorld() {
  await seed({
    ...['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'erin', 'gina'].reduce(
      (all, uid) => ({ ...all, ...account(uid) }),
      {},
    ),
    ...mutualContacts('alice', 'bob'),
    ...mutualContacts('alice', 'carol'),
    'contacts/bob/gina': entry('gina'),
    'contactRequests/alice/dave': entry('dave'),
    'sentRequests/dave/alice': { email: emailOf('alice'), createdAt: 1 },
    'blocks/alice/frank': entry('frank'),
    'blocks/erin/alice': entry('alice'),
    'deletedUsers/gina': { deletedAt: 5 },
    ...seededScrap(),
  });
}

/** W33 as the app builds it (src/lib/scraps.ts). */
const w33 = (author: string, owner: string, id: string, text = 'Feliz aniversário!') =>
  buildScrapWrite({ authorUid: author, authorName: author, ownerUid: owner, scrapId: id, text, timestamp: NOW });
const writeScrap = (author: string, owner: string, id: string, changes = w33(author, owner, id)) =>
  db(author).ref().update(changes);
const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const listQuery = (reader: ReturnType<typeof db>, owner = 'alice', limit = 20) =>
  reader.ref(`scraps/${owner}`).orderByChild('createdAt').limitToLast(limit).get();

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

describe('W33: writing a scrap', () => {
  it('should accept Bob’s full W33 on Alice’s profile', async () => {
    await assertSucceeds(writeScrap('bob', 'alice', 's1'));
    assert.equal(((await readRaw('scraps/alice/s1')) as { text: string }).text, 'Feliz aniversário!');
    assert.deepEqual(await readRaw('socialOut/bob/scraps/s1'), { ownerUid: 'alice' });
    assert.equal(((await readRaw('socialRate/bob/scrap')) as { id: string }).id, 's1');
  });

  it('should deny W33 without the socialOut entry', async () => {
    await assertFails(writeScrap('bob', 'alice', 's1', without(w33('bob', 'alice', 's1'), 'socialOut/bob/scraps/s1')));
  });

  it('should deny W33 with a wrong ownerUid in socialOut', async () => {
    await assertFails(
      writeScrap('bob', 'alice', 's1', { ...w33('bob', 'alice', 's1'), 'socialOut/bob/scraps/s1': { ownerUid: 'carol' } }),
    );
  });

  it('should deny W33 without socialRate', async () => {
    await assertFails(writeScrap('bob', 'alice', 's1', without(w33('bob', 'alice', 's1'), 'socialRate/bob/scrap')));
  });

  it('should deny W33 with the socialRate id of another scrap', async () => {
    await assertFails(
      writeScrap('bob', 'alice', 's1', { ...w33('bob', 'alice', 's1'), 'socialRate/bob/scrap': { at: NOW, id: 's2' } }),
    );
  });

  it('should deny two scraps in the same operation', async () => {
    const second = w33('bob', 'alice', 's2');
    await assertFails(
      writeScrap('bob', 'alice', 's1', {
        ...w33('bob', 'alice', 's1'),
        'scraps/alice/s2': second['scraps/alice/s2'],
        'socialOut/bob/scraps/s2': second['socialOut/bob/scraps/s2'],
      }),
    );
  });

  it('should deny a second scrap 9 s later, on any profile', async () => {
    await seed({ ...mutualContacts('bob', 'carol'), 'socialRate/bob/scrap': { at: Date.now() - 9000, id: 'old' } });
    await assertFails(writeScrap('bob', 'carol', 's1'));
  });

  it('should accept a second scrap 10 s later', async () => {
    await seed({ 'socialRate/bob/scrap': { at: Date.now() - 10000, id: 'old' } });
    await assertSucceeds(writeScrap('bob', 'alice', 's1'));
  });

  describe('R-SOC-1: reusing the id of the last scrap without writing socialRate', () => {
    const reuse = (owner: string, id: string) => without(w33('bob', owner, id), 'socialRate/bob/scrap');

    for (const [label, secondsAgo] of [['before 10 s', 3000], ['after 10 s', 60000]] as const) {
      it(`should deny reusing the id on another profile, overwriting socialOut (${label})`, async () => {
        await seed({
          ...mutualContacts('bob', 'carol'),
          'socialRate/bob/scrap': { at: Date.now() - secondsAgo, id: SEEDED_SCRAP },
        });
        await assertFails(writeScrap('bob', 'carol', SEEDED_SCRAP, reuse('carol', SEEDED_SCRAP)));
        assert.deepEqual(await readRaw(`socialOut/bob/scraps/${SEEDED_SCRAP}`), { ownerUid: 'alice' });
      });
    }

    it('should deny recreating the id on the same profile after deleting it', async () => {
      await seed({ 'socialRate/bob/scrap': { at: Date.now() - 60000, id: SEEDED_SCRAP } });
      await assertSucceeds(
        db('bob').ref().update(
          buildScrapDeletion({ myUid: 'bob', ownerUid: 'alice', authorUid: 'bob', scrapId: SEEDED_SCRAP }),
        ),
      );
      await assertFails(writeScrap('bob', 'alice', SEEDED_SCRAP, reuse('alice', SEEDED_SCRAP)));
    });
  });

  it('should deny overwriting an existing socialOut entry with another ownerUid (R-SOC-1)', async () => {
    await seed({
      ...mutualContacts('bob', 'carol'),
      'scraps/carol/s-seeded': { authorUid: 'bob', authorName: 'bob', text: 'Oi', createdAt: 1 },
    });
    await assertFails(db('bob').ref(`socialOut/bob/scraps/${SEEDED_SCRAP}`).set({ ownerUid: 'carol' }));
  });

  it('should deny Bob deleting socialRate/bob/scrap or socialRate/bob without the marker', async () => {
    await seed({ 'socialRate/bob/scrap': { at: 1, id: 'old' } });
    await assertFails(db('bob').ref('socialRate/bob/scrap').remove());
    await assertFails(db('bob').ref('socialRate/bob').remove());
  });

  it('should deny Alice writing on her own profile (S-SOC-1)', async () => {
    await assertFails(writeScrap('alice', 'alice', 's1'));
  });

  for (const [writer, why] of [
    ['eve', 'stranger'],
    ['dave', 'pending request'],
    ['frank', 'Alice blocked him'],
    ['erin', 'she blocked Alice'],
    ['gina', 'deletion marker'],
  ]) {
    it(`should deny ${writer} (${why}) writing on Alice’s profile`, async () => {
      await assertFails(writeScrap(writer, 'alice', 's1'));
    });
  }

  it('should deny ex-Bob after W8', async () => {
    await seed({ 'contacts/alice/bob': null, 'contacts/bob/alice': null });
    await assertFails(writeScrap('bob', 'alice', 's1'));
  });

  it('should deny Bob writing on Gina’s profile (deleted account)', async () => {
    await assertFails(writeScrap('bob', 'gina', 's1'));
  });

  it('should deny an authorUid that is not me', async () => {
    const changes = w33('bob', 'alice', 's1');
    changes['scraps/alice/s1'] = { ...(changes['scraps/alice/s1'] as object), authorUid: 'carol' };
    await assertFails(writeScrap('bob', 'alice', 's1', changes));
  });

  it('should deny an authorName different from users/bob/name', async () => {
    const changes = w33('bob', 'alice', 's1');
    changes['scraps/alice/s1'] = { ...(changes['scraps/alice/s1'] as object), authorName: 'Outro' };
    await assertFails(writeScrap('bob', 'alice', 's1', changes));
  });

  for (const [label, text] of [
    ['empty', ''],
    ['501 characters', 'a'.repeat(501)],
    ['a space at the start', ' oi'],
    ['a space at the end', 'oi '],
  ]) {
    it(`should deny a text with ${label}`, async () => {
      // Written raw: the app trims before writing.
      const changes = w33('bob', 'alice', 's1');
      changes['scraps/alice/s1'] = { ...(changes['scraps/alice/s1'] as object), text };
      await assertFails(writeScrap('bob', 'alice', 's1', changes));
    });
  }

  it('should accept a 500-character text', async () => {
    await assertSucceeds(writeScrap('bob', 'alice', 's1', w33('bob', 'alice', 's1', 'a'.repeat(500))));
  });

  it('should deny a createdAt from the client clock and an extra field', async () => {
    const clientClock = w33('bob', 'alice', 's1');
    clientClock['scraps/alice/s1'] = { ...(clientClock['scraps/alice/s1'] as object), createdAt: Date.now() };
    await assertFails(writeScrap('bob', 'alice', 's1', clientClock));
    const extra = w33('bob', 'alice', 's2');
    extra['scraps/alice/s2'] = { ...(extra['scraps/alice/s2'] as object), photo: 'x' };
    await assertFails(writeScrap('bob', 'alice', 's2', extra));
  });

  it('should deny overwriting an existing scrap', async () => {
    await assertFails(writeScrap('bob', 'alice', SEEDED_SCRAP));
  });
});

describe('W34: deleting a scrap', () => {
  it('should let Alice (owner) delete Bob’s scrap, leaving his socialOut entry loose', async () => {
    await assertSucceeds(db('alice').ref().update(buildScrapDeletion({ myUid: 'alice', ownerUid: 'alice', authorUid: 'bob', scrapId: SEEDED_SCRAP })));
    assert.equal(await readRaw(`scraps/alice/${SEEDED_SCRAP}`), null);
    assert.ok(await readRaw(`socialOut/bob/scraps/${SEEDED_SCRAP}`));
  });

  it('should let Bob delete his own scrap with his socialOut entry', async () => {
    await assertSucceeds(db('bob').ref().update(buildScrapDeletion({ myUid: 'bob', ownerUid: 'alice', authorUid: 'bob', scrapId: SEEDED_SCRAP })));
    assert.equal(await readRaw(`socialOut/bob/scraps/${SEEDED_SCRAP}`), null);
  });

  it('should let Bob delete his own scrap without touching socialOut', async () => {
    await assertSucceeds(db('bob').ref(`scraps/alice/${SEEDED_SCRAP}`).remove());
  });

  it('should let ex-Bob and Frank (blocked) delete their own scraps', async () => {
    await seed({ 'contacts/alice/bob': null, 'contacts/bob/alice': null, ...seededScrap('frank', 'alice', 's-frank') });
    await assertSucceeds(db('bob').ref(`scraps/alice/${SEEDED_SCRAP}`).remove());
    await assertSucceeds(db('frank').ref('scraps/alice/s-frank').remove());
  });

  it('should deny Carol and Eve deleting Bob’s scrap on Alice’s profile', async () => {
    await assertFails(db('carol').ref(`scraps/alice/${SEEDED_SCRAP}`).remove());
    await assertFails(db('eve').ref(`scraps/alice/${SEEDED_SCRAP}`).remove());
  });

  it('should accept deleting a scrap that no longer exists (V8, D-SOC-10)', async () => {
    await assertSucceeds(db('carol').ref('scraps/alice/missing').remove());
  });

  it('should deny Alice deleting the whole scraps/alice without the marker', async () => {
    await assertFails(db('alice').ref('scraps/alice').remove());
  });
});

describe('reads (BR-SOC-001)', () => {
  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} list Alice’s scraps`, async () => {
      const snapshot = await assertSucceeds(listQuery(db(reader)));
      assert.equal(snapshot.numChildren(), 1);
    });
  }

  for (const reader of ['dave', 'eve', 'frank', 'erin', 'gina']) {
    it(`should deny ${reader} listing Alice’s scraps`, async () => {
      await assertFails(listQuery(db(reader)));
    });
  }

  it('should deny an anonymous reader and ex-Bob', async () => {
    await assertFails(listQuery(anonymousDb()));
    await seed({ 'contacts/alice/bob': null, 'contacts/bob/alice': null });
    await assertFails(listQuery(db('bob')));
  });

  it('should deny a list without orderByChild(createdAt), with limitToLast(51) or without a limit', async () => {
    await assertFails(db('bob').ref('scraps/alice').limitToLast(20).get());
    await assertFails(listQuery(db('bob'), 'alice', 51));
    await assertFails(db('bob').ref('scraps/alice').orderByChild('createdAt').get());
  });

  it('should accept the "Ver mais" page with endAt and limitToLast(21)', async () => {
    await assertSucceeds(
      db('carol').ref('scraps/alice').orderByChild('createdAt').endAt(1, SEEDED_SCRAP).limitToLast(21).get(),
    );
  });

  it('should let Bob (also ex-Bob) read his own scrap by id, but not Carol', async () => {
    await assertSucceeds(db('bob').ref(`scraps/alice/${SEEDED_SCRAP}`).get());
    await assertFails(db('carol').ref(`scraps/alice/${SEEDED_SCRAP}`).get());
    await seed({ 'contacts/alice/bob': null, 'contacts/bob/alice': null });
    await assertSucceeds(db('bob').ref(`scraps/alice/${SEEDED_SCRAP}`).get());
  });
});

describe('socialOut/bob', () => {
  it('should let Bob read it, but not Alice nor Eve; Alice cannot write it', async () => {
    await assertSucceeds(db('bob').ref('socialOut/bob').get());
    await assertFails(db('alice').ref('socialOut/bob').get());
    await assertFails(db('eve').ref('socialOut/bob').get());
    await assertFails(db('alice').ref('socialOut/bob/scraps/x').set({ ownerUid: 'alice' }));
  });

  it('should deny an entry pointing to a scrap of someone else', async () => {
    await seed(seededScrap('carol', 'alice', 's-carol'));
    await assertFails(db('bob').ref('socialOut/bob/scraps/s-carol').set({ ownerUid: 'alice' }));
  });

  it('should deny deleting the entry while the scrap exists, and accept it once loose', async () => {
    await assertFails(db('bob').ref(`socialOut/bob/scraps/${SEEDED_SCRAP}`).remove());
    await seed({ [`scraps/alice/${SEEDED_SCRAP}`]: null });
    await assertSucceeds(db('bob').ref(`socialOut/bob/scraps/${SEEDED_SCRAP}`).remove());
  });

  it('should deny a branch that is not published yet (testimonials)', async () => {
    await assertFails(db('bob').ref('socialOut/bob/testimonials/alice').set({ ownerUid: 'alice' }));
  });
});

describe('W30 with scraps (BR-SOC-014)', () => {
  /** Bob's W30: his scrap on Alice's profile, Carol's scrap on his and his scrap rate. */
  const bobW30 = (writtenScraps = [{ scrapId: SEEDED_SCRAP, ownerUid: 'alice' }]) =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice', 'carol', 'gina'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenScraps,
      timestamp: NOW,
    });

  beforeEach(async () => {
    await seed({
      ...mutualContacts('bob', 'carol'),
      ...seededScrap('carol', 'bob', 's-on-bob'),
      'socialRate/bob/scrap': { at: 1, id: SEEDED_SCRAP },
    });
  });

  it('should delete received and written scraps, socialOut and socialRate with the marker', async () => {
    await assertSucceeds(db('bob').ref().update(bobW30()));
    assert.ok(await readRaw('deletedUsers/bob'));
    for (const path of [`scraps/alice/${SEEDED_SCRAP}`, 'scraps/bob', 'socialOut/bob', 'socialRate/bob']) {
      assert.equal(await readRaw(path), null, path);
    }
    // Carol's entry pointing to the deleted profile stays loose (harmless).
    assert.ok(await readRaw('socialOut/carol/scraps/s-on-bob'));
  });

  it('should deny W30 that leaves Bob’s scrap on Alice’s profile', async () => {
    await assertFails(db('bob').ref().update(without(bobW30(), `scraps/alice/${SEEDED_SCRAP}`)));
  });

  it('should deny W30 that leaves the received scraps, the rate or the written entry', async () => {
    for (const path of ['scraps/bob', 'socialRate/bob', `socialOut/bob/scraps/${SEEDED_SCRAP}`]) {
      await assertFails(db('bob').ref().update(without(bobW30(), path)), path);
    }
  });

  it('should accept a written scrap that Alice already deleted (loose entry)', async () => {
    await seed({ [`scraps/alice/${SEEDED_SCRAP}`]: null });
    await assertSucceeds(db('bob').ref().update(bobW30()));
    assert.equal(await readRaw('socialOut/bob'), null);
  });
});
