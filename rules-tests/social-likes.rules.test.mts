// STEP-SOC-05 (DM-15, W40/W41, A38): `likes`, `posts/{a}/{p}/likeCount/.write`
// and `socialOut/{uid}/likes` — the counter moves ±1 only together with the
// like, no double like, never below 0, blocked/ex-contacts/strangers cannot
// like (but can unlike their old like), reads of who liked, W39 deleting the
// likes and the W30 of the liker (BR-SOC-014). V13: increment(-1) reaches the
// rules resolved. rules-tests.md §13.5, rules-design §35. Runs ONLY on the
// emulator:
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
const { buildPostDeletion } = await import('../src/lib/posts.ts');
const { buildLikeWrite, buildUnlikeWrite } = await import('../src/lib/likes.ts');

const NOW = { '.sv': 'timestamp' };
const INCREMENT = (delta: number) => ({ '.sv': { increment: delta } });

const NAMESPACE = 'demo-teams-social-likes';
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

const likeCountOf = async (author = 'alice', postId = 'p1') =>
  (await readRaw(`posts/${author}/${postId}/likeCount`)) as number;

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

/** A post Alice already has, as the app wrote it (feed for Alice, Bob and Carol). */
const seededPost = (id: string, likeCount = 0) => ({
  [`posts/alice/${id}`]: { text: 'Oi', createdAt: 1, likeCount, commentCount: 0 },
  ...Object.fromEntries(['alice', 'bob', 'carol'].map(reader => [`feed/${reader}/${id}`, { authorUid: 'alice', createdAt: 1 }])),
});

/** A like that already exists, with its socialOut entry and the counter that counts it. */
const seededLike = (liker: string, postId = 'p1') => ({
  [`likes/alice/${postId}/${liker}`]: { authorName: liker, createdAt: 1 },
  [`socialOut/${liker}/likes/${postId}`]: { postAuthorUid: 'alice' },
});

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave has a pending request with Alice.
 * Frank and Erin are Alice's contacts here too, so the block is what denies:
 * Alice blocked Frank, Erin blocked Alice. Gina has the deletion marker.
 */
async function seedWorld() {
  await seed({
    ...['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'erin', 'gina'].reduce(
      (all, uid) => ({ ...all, ...account(uid) }),
      {},
    ),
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
    ...seededPost('p1'),
  });
}

/** W40 / W41 as the app builds them (src/lib/likes.ts). */
const w40 = (liker: string, { postId = 'p1', delta = 1 } = {}) =>
  buildLikeWrite({
    likerUid: liker,
    likerName: liker,
    postAuthorUid: 'alice',
    postId,
    timestamp: NOW,
    countIncrement: INCREMENT(delta),
  });
const w41 = (liker: string, { postId = 'p1', delta = -1 } = {}) =>
  buildUnlikeWrite({
    likerUid: liker,
    postAuthorUid: 'alice',
    postId,
    countDecrement: INCREMENT(delta),
  });
const w39 = (id = 'p1') =>
  buildPostDeletion({
    authorUid: 'alice',
    post: { id },
    readerUids: ['bob', 'carol'],
    timestamp: NOW,
    countDecrement: INCREMENT(-1),
  });
const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const removeContacts = (first: string, second: string) =>
  seed({ [`contacts/${first}/${second}`]: null, [`contacts/${second}/${first}`]: null });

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

describe('W40/W41: like and unlike', () => {
  it('should accept Bob liking (+1) and unliking (−1, V13)', async () => {
    await assertSucceeds(write('bob', w40('bob')));
    assert.equal(await likeCountOf(), 1);
    assert.deepEqual(await readRaw('socialOut/bob/likes/p1'), { postAuthorUid: 'alice' });
    assert.equal(((await readRaw('likes/alice/p1/bob')) as { authorName: string }).authorName, 'bob');

    await assertSucceeds(write('bob', w41('bob')));
    assert.equal(await likeCountOf(), 0);
    assert.equal(await readRaw('likes/alice/p1/bob'), null);
    assert.equal(await readRaw('socialOut/bob'), null);
  });

  it('should accept Alice liking her own post', async () => {
    await assertSucceeds(write('alice', w40('alice')));
    assert.equal(await likeCountOf(), 1);
  });

  it('should deny a like without +1, with +2 or without the socialOut entry', async () => {
    await assertFails(write('bob', without(w40('bob'), 'posts/alice/p1/likeCount')));
    await assertFails(write('bob', w40('bob', { delta: 2 })));
    await assertFails(write('bob', without(w40('bob'), 'socialOut/bob/likes/p1')));
    assert.equal(await likeCountOf(), 0);
  });

  it('should deny a double like (second device of the same person)', async () => {
    await assertSucceeds(write('bob', w40('bob')));
    await assertFails(write('bob', w40('bob')));
    assert.equal(await likeCountOf(), 1);
  });

  it('should deny an unlike without −1 or with −2', async () => {
    await seed({ ...seededPost('p1', 2), ...seededLike('bob'), ...seededLike('carol') });
    await assertFails(write('bob', without(w41('bob'), 'posts/alice/p1/likeCount')));
    await assertFails(write('bob', w41('bob', { delta: -2 })));
    assert.equal(await likeCountOf(), 2);
  });

  it('should deny a like with a forged authorName or a client createdAt', async () => {
    await assertFails(
      write('bob', { ...w40('bob'), 'likes/alice/p1/bob': { authorName: 'Alice', createdAt: NOW } }),
    );
    await assertFails(
      write('bob', { ...w40('bob'), 'likes/alice/p1/bob': { authorName: 'bob', createdAt: 123 } }),
    );
  });

  it('should deny likeCount ±1 without the matching like (Bob or Eve)', async () => {
    for (const uid of ['bob', 'eve']) {
      await assertFails(write(uid, { 'posts/alice/p1/likeCount': INCREMENT(1) }), uid);
    }
    await seed({ ...seededPost('p1', 1), ...seededLike('carol') });
    for (const uid of ['bob', 'eve']) {
      await assertFails(write(uid, { 'posts/alice/p1/likeCount': INCREMENT(-1) }), uid);
    }
    assert.equal(await likeCountOf(), 1);
  });

  it('should deny the counter going below 0', async () => {
    await seed({ ...seededLike('bob'), 'posts/alice/p1/likeCount': 0 });
    await assertFails(write('bob', w41('bob')));
  });

  it('should deny liking a post that does not exist', async () => {
    await assertFails(write('bob', w40('bob', { postId: 'ghost' })));
  });

  for (const liker of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${liker} liking (stranger, pending request, blocked, marker)`, async () => {
      await assertFails(write(liker, w40(liker)));
    });
  }

  it('should deny ex-Bob liking', async () => {
    await removeContacts('alice', 'bob');
    await assertFails(write('bob', w40('bob')));
  });

  it('should accept ex-Bob and blocked Frank unliking their old like (−1)', async () => {
    await seed({ ...seededPost('p1', 2), ...seededLike('bob'), ...seededLike('frank') });
    await removeContacts('alice', 'bob');
    await assertSucceeds(write('bob', w41('bob')));
    await assertSucceeds(write('frank', w41('frank')));
    assert.equal(await likeCountOf(), 0);
  });

  it('should count both when Bob and Carol like at the same time (V1/V13)', async () => {
    await Promise.all([assertSucceeds(write('bob', w40('bob'))), assertSucceeds(write('carol', w40('carol')))]);
    assert.equal(await likeCountOf(), 2);
  });
});

describe('socialOut/{uid}/likes', () => {
  it('should deny the entry alone (without the like in the operation)', async () => {
    await assertFails(write('bob', { 'socialOut/bob/likes/p1': { postAuthorUid: 'alice' } }));
  });

  it('should deny removing the entry while the like exists', async () => {
    await seed({ ...seededPost('p1', 1), ...seededLike('bob') });
    await assertFails(write('bob', { 'socialOut/bob/likes/p1': null }));
  });

  it('should accept removing the loose entry of a deleted post', async () => {
    await seed({ 'socialOut/bob/likes/gone': { postAuthorUid: 'alice' } });
    await assertSucceeds(write('bob', { 'socialOut/bob/likes/gone': null }));
  });

  it('should deny writing into someone else’s socialOut', async () => {
    await assertFails(write('carol', { ...w40('bob'), 'socialOut/bob/likes/p1': { postAuthorUid: 'alice' } }));
  });
});

describe('A38: reads', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', 1), ...seededLike('bob') });
  });

  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} read who liked`, async () => {
      await assertSucceeds(db(reader).ref('likes/alice/p1').get());
    });
  }

  for (const reader of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${reader} reading who liked`, async () => {
      await assertFails(db(reader).ref('likes/alice/p1').get());
    });
  }

  it('should deny an anonymous reader and the whole likes/alice node', async () => {
    await assertFails(anonymousDb().ref('likes/alice/p1').get());
    await assertFails(db('alice').ref('likes/alice').get());
  });

  it('should let ex-Bob read only his own like by id', async () => {
    await removeContacts('alice', 'bob');
    await assertSucceeds(db('bob').ref('likes/alice/p1/bob').get());
    await assertFails(db('bob').ref('likes/alice/p1').get());
    await assertFails(db('eve').ref('likes/alice/p1/bob').get());
  });
});

describe('W39 and the likes', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', 1), ...seededLike('bob') });
  });

  it('should accept W39 of a liked post with likes/alice/p1 = null', async () => {
    await assertSucceeds(write('alice', w39()));
    assert.equal(await readRaw('posts/alice/p1'), null);
    assert.equal(await readRaw('likes/alice/p1'), null);
    // Bob's loose entry stays (harmless; he removes it when he finds it).
    assert.ok(await readRaw('socialOut/bob/likes/p1'));
  });

  it('should deny W39 of a liked post without likes/alice/p1 = null', async () => {
    await assertFails(write('alice', without(w39(), 'likes/alice/p1')));
  });

  it('should accept W39 of a post without likes (null on a missing node)', async () => {
    await seed({ ...seededPost('p2') });
    await assertSucceeds(write('alice', w39('p2')));
  });

  it('should deny Alice deleting likes/alice/p1 with the post still there', async () => {
    await assertFails(write('alice', { 'likes/alice/p1': null }));
  });

  it('should deny Bob deleting the likes of Alice’s post', async () => {
    await assertFails(write('bob', { 'likes/alice/p1': null }));
  });
});

describe('W30 and the likes (BR-SOC-014)', () => {
  const bobW30 = (writtenLikes: { postId: string; postAuthorUid: string; isStillLiked: boolean }[]) =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenLikes,
      timestamp: NOW,
      counterIncrement: INCREMENT,
    });
  const aliceW30 = () =>
    buildAccountDeletionUpdate({
      myUid: 'alice',
      myEmail: emailOf('alice'),
      contactUids: ['bob', 'carol', 'frank', 'erin', 'gina'],
      receivedFromUids: ['dave'],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenLikes: [{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }],
      timestamp: NOW,
      counterIncrement: INCREMENT,
    });

  beforeEach(async () => {
    await seed({ ...seededPost('p1', 2), ...seededLike('bob'), ...seededLike('carol') });
  });

  it('should accept Bob’s W30 removing his like on Alice’s post with −1', async () => {
    await assertSucceeds(write('bob', bobW30([{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }])));
    assert.equal(await likeCountOf(), 1);
    assert.equal(await readRaw('likes/alice/p1/bob'), null);
    assert.ok(await readRaw('deletedUsers/bob'));
  });

  it('should deny Bob’s W30 without adjusting the counter', async () => {
    await assertFails(
      write('bob', without(bobW30([{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }]), 'posts/alice/p1/likeCount')),
    );
  });

  it('should deny Bob’s W30 without deleting the like', async () => {
    await assertFails(
      write('bob', without(bobW30([{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }]), 'likes/alice/p1/bob')),
    );
  });

  it('should deny Bob’s W30 leaving his socialOut like entry (marker)', async () => {
    await assertFails(
      write('bob', without(bobW30([{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: true }]), 'socialOut/bob/likes/p1')),
    );
  });

  it('should deny Bob, with the marker already written, lowering the counter without removing a like', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(write('bob', { 'posts/alice/p1/likeCount': INCREMENT(-1) }));
    await assertFails(
      write('bob', { 'likes/alice/p1/bob': null, 'socialOut/bob/likes/p1': null, 'posts/alice/p1/likeCount': INCREMENT(-2) }),
    );
    assert.equal(await likeCountOf(), 2);
  });

  it('should accept Bob’s W30 with only a loose entry of a deleted post', async () => {
    await seed({ ...seededPost('p1', 1), 'likes/alice/p1/bob': null, 'socialOut/bob/likes/p1': { postAuthorUid: 'alice' } });
    await assertSucceeds(write('bob', bobW30([{ postId: 'p1', postAuthorUid: 'alice', isStillLiked: false }])));
  });

  it('should accept Alice’s W30 deleting the likes on her posts and her own like entry', async () => {
    await seed({
      ...seededPost('p1', 3),
      'likes/alice/p1/alice': { authorName: 'alice', createdAt: 1 },
      'socialOut/alice/likes/p1': { postAuthorUid: 'alice' },
    });
    await assertSucceeds(write('alice', aliceW30()));
    assert.equal(await readRaw('likes/alice'), null);
  });

  it('should deny Alice’s W30 without likes/alice = null', async () => {
    await assertFails(write('alice', without(aliceW30(), 'likes/alice')));
  });

  it('should deny deleting likes/alice without the marker', async () => {
    await assertFails(write('alice', { 'likes/alice': null }));
  });
});
