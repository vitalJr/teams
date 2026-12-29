// STEP-SOC-06 (DM-15, W42/W43, A39/A40): `comments`, the `lastComment*`
// fields and `commentCount/.write` in `posts`, `socialOut/{uid}/comments` and
// `socialRate/{uid}/comment` — who can comment and delete, the counter moves
// ±1 only tied to the comment id written in the same operation, 5 s between
// comments, no comment on a missing post, reads (V11: `limitToFirst` reaches
// the rules), W39 deleting the comments and the W30 of the commenter
// (BR-SOC-014, increment(-k)). rules-tests.md §13.6, rules-design §36. Runs
// ONLY on the emulator:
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
const { buildCommentDeletion, buildCommentWrite, buildMyCommentEntryRemoval } = await import(
  '../src/lib/comments.ts'
);

const NOW = { '.sv': 'timestamp' };
const INCREMENT = (delta: number) => ({ '.sv': { increment: delta } });

const NAMESPACE = 'demo-teams-social-comments';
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

const commentCountOf = async (postId = 'p1') =>
  (await readRaw(`posts/alice/${postId}/commentCount`)) as number;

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

/** A post Alice already has, as the app wrote it. */
const seededPost = (id: string, commentCount = 0) => ({
  [`posts/alice/${id}`]: { text: 'Oi', createdAt: 1, likeCount: 0, commentCount },
  ...Object.fromEntries(['alice', 'bob', 'carol'].map(reader => [`feed/${reader}/${id}`, { authorUid: 'alice', createdAt: 1 }])),
});

/** A comment that already exists, with its socialOut entry (the counter is seeded apart). */
const seededComment = (author: string, commentId: string, postId = 'p1', createdAt = 1) => ({
  [`comments/alice/${postId}/${commentId}`]: { authorUid: author, authorName: author, text: 'Oi', createdAt },
  [`socialOut/${author}/comments/${commentId}`]: { postAuthorUid: 'alice', postId },
});

/**
 * Characters of rules-tests.md §13: Bob and Carol are Alice's contacts (not
 * each other's), Eve is a stranger, Dave has a pending request with Alice.
 * Frank and Erin are Alice's contacts too, so the block is what denies: Alice
 * blocked Frank, Erin blocked Alice. Gina has the deletion marker.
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

/** W42 / W43 as the app builds them (src/lib/comments.ts). */
const w42 = (author: string, commentId: string, { postId = 'p1', text = 'Que foto linda!', delta = 1 } = {}) =>
  buildCommentWrite({
    authorUid: author,
    authorName: author,
    post: { authorUid: 'alice', id: postId },
    commentId,
    text,
    timestamp: NOW,
    countIncrement: INCREMENT(delta),
  });
const w43 = (me: string, author: string, commentId: string, { postId = 'p1', delta = -1 } = {}) =>
  buildCommentDeletion({
    myUid: me,
    post: { authorUid: 'alice', id: postId },
    comment: { id: commentId, authorUid: author },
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

describe('W42: comment', () => {
  it('should accept Bob commenting (+1, lastCommentId, server lastCommentAt, socialOut, socialRate)', async () => {
    await assertSucceeds(write('bob', w42('bob', 'c1')));
    assert.equal(await commentCountOf(), 1);
    const post = (await readRaw('posts/alice/p1')) as { lastCommentId: string; lastCommentAt: number };
    assert.equal(post.lastCommentId, 'c1');
    assert.equal(typeof post.lastCommentAt, 'number');
    assert.deepEqual(await readRaw('socialOut/bob/comments/c1'), { postAuthorUid: 'alice', postId: 'p1' });
    assert.equal(((await readRaw('socialRate/bob/comment')) as { id: string }).id, 'c1');
  });

  it('should accept Alice commenting on her own post', async () => {
    await assertSucceeds(write('alice', w42('alice', 'c1')));
    assert.equal(await commentCountOf(), 1);
  });

  it('should deny W42 without +1 or with +2', async () => {
    await assertFails(write('bob', without(w42('bob', 'c1'), 'posts/alice/p1/commentCount')));
    await assertFails(write('bob', w42('bob', 'c1', { delta: 2 })));
    assert.equal(await commentCountOf(), 0);
  });

  it('should deny W42 without lastCommentId or with the id of another comment', async () => {
    await assertFails(write('bob', without(w42('bob', 'c1'), 'posts/alice/p1/lastCommentId')));
    await seed(seededComment('carol', 'c0'));
    await assertFails(write('bob', { ...w42('bob', 'c1'), 'posts/alice/p1/lastCommentId': 'c0' }));
  });

  it('should deny W42 with lastCommentAt missing or from the client', async () => {
    await assertFails(write('bob', without(w42('bob', 'c1'), 'posts/alice/p1/lastCommentAt')));
    await assertFails(write('bob', { ...w42('bob', 'c1'), 'posts/alice/p1/lastCommentAt': 123 }));
  });

  it('should deny W42 without socialRate, without socialOut or with the wrong postId in socialOut', async () => {
    await assertFails(write('bob', without(w42('bob', 'c1'), 'socialRate/bob/comment')));
    await assertFails(write('bob', without(w42('bob', 'c1'), 'socialOut/bob/comments/c1')));
    await seed(seededPost('p2'));
    await assertFails(
      write('bob', { ...w42('bob', 'c1'), 'socialOut/bob/comments/c1': { postAuthorUid: 'alice', postId: 'p2' } }),
    );
    assert.equal(await commentCountOf(), 0);
  });

  it('should deny two comments in one operation', async () => {
    const both = { ...w42('bob', 'c1'), ...w42('bob', 'c2', { delta: 2 }) };
    await assertFails(write('bob', both));
  });

  it('should deny a second comment 4 s after the previous one and accept it after 5 s', async () => {
    await seed({ 'socialRate/bob/comment': { at: Date.now() - 4000, id: 'old' } });
    await assertFails(write('bob', w42('bob', 'c1')));
    await seed({ 'socialRate/bob/comment': { at: Date.now() - 5200, id: 'old' } });
    await assertSucceeds(write('bob', w42('bob', 'c1')));
  });

  it('should deny an empty text and 501 characters, and accept 500', async () => {
    await assertFails(write('bob', { ...w42('bob', 'c1'), 'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'bob', text: '', createdAt: NOW } }));
    await assertFails(write('bob', w42('bob', 'c1', { text: 'a'.repeat(501) })));
    await assertSucceeds(write('bob', w42('bob', 'c1', { text: 'a'.repeat(500) })));
  });

  it('should deny a forged authorName or a client createdAt', async () => {
    await assertFails(
      write('bob', { ...w42('bob', 'c1'), 'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'Alice', text: 'Oi', createdAt: NOW } }),
    );
    await assertFails(
      write('bob', { ...w42('bob', 'c1'), 'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'bob', text: 'Oi', createdAt: 123 } }),
    );
  });

  for (const commenter of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${commenter} commenting (stranger, pending request, blocked, marker)`, async () => {
      await assertFails(write(commenter, w42(commenter, 'c1')));
    });
  }

  it('should deny ex-Bob commenting', async () => {
    await removeContacts('alice', 'bob');
    await assertFails(write('bob', w42('bob', 'c1')));
  });

  it('should deny commenting on a post that does not exist (nothing is written)', async () => {
    await assertFails(write('bob', w42('bob', 'c1', { postId: 'ghost' })));
    assert.equal(await readRaw('posts/alice/ghost'), null);
    assert.equal(await readRaw('comments/alice/ghost'), null);
  });

  it('should count both when Bob and Carol comment at the same time', async () => {
    await Promise.all([
      assertSucceeds(write('bob', w42('bob', 'c1'))),
      assertSucceeds(write('carol', w42('carol', 'c2'))),
    ]);
    assert.equal(await commentCountOf(), 2);
  });
});

describe('W43: delete a comment', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', 2), ...seededComment('bob', 'c1'), ...seededComment('carol', 'c2') });
  });

  it('should accept Bob deleting his own (−1, socialOut entry out)', async () => {
    await assertSucceeds(write('bob', w43('bob', 'bob', 'c1')));
    assert.equal(await commentCountOf(), 1);
    assert.equal(await readRaw('comments/alice/p1/c1'), null);
    assert.equal(await readRaw('socialOut/bob'), null);
  });

  it('should accept ex-Bob deleting his own', async () => {
    await removeContacts('alice', 'bob');
    await assertSucceeds(write('bob', w43('bob', 'bob', 'c1')));
    assert.equal(await commentCountOf(), 1);
  });

  it('should accept Alice deleting Bob’s comment (his socialOut entry stays loose)', async () => {
    await assertSucceeds(write('alice', w43('alice', 'bob', 'c1')));
    assert.equal(await commentCountOf(), 1);
    assert.ok(await readRaw('socialOut/bob/comments/c1'));
  });

  it('should deny Carol deleting Bob’s comment', async () => {
    await assertFails(write('carol', w43('carol', 'bob', 'c1')));
  });

  it('should deny deleting without −1 or without lastRemovedCommentId', async () => {
    await assertFails(write('bob', without(w43('bob', 'bob', 'c1'), 'posts/alice/p1/commentCount')));
    await assertFails(write('bob', without(w43('bob', 'bob', 'c1'), 'posts/alice/p1/lastRemovedCommentId')));
    assert.equal(await commentCountOf(), 2);
  });

  it('should deny two comments deleted with one −1', async () => {
    await assertFails(write('alice', { ...w43('alice', 'bob', 'c1'), 'comments/alice/p1/c2': null }));
  });

  it('should deny commentCount −1 without deleting a comment', async () => {
    await assertFails(write('bob', { 'posts/alice/p1/commentCount': INCREMENT(-1) }));
    await assertFails(write('eve', { 'posts/alice/p1/commentCount': INCREMENT(-1) }));
    assert.equal(await commentCountOf(), 2);
  });

  it('should deny lastRemovedCommentId pointing at an existing comment', async () => {
    await assertFails(
      write('alice', { 'posts/alice/p1/commentCount': INCREMENT(-1), 'posts/alice/p1/lastRemovedCommentId': 'c2' }),
    );
  });

  it('should deny commentCount +1 without a new comment (Bob or Eve)', async () => {
    for (const uid of ['bob', 'eve']) {
      await assertFails(write(uid, { 'posts/alice/p1/commentCount': INCREMENT(1) }), uid);
    }
  });

  it('race Alice × Bob: the second with −1 is denied; with only the socialOut entry it is accepted', async () => {
    await assertSucceeds(write('alice', w43('alice', 'bob', 'c1')));
    await assertFails(write('bob', w43('bob', 'bob', 'c1')));
    await assertSucceeds(write('bob', buildMyCommentEntryRemoval('bob', 'c1')));
    assert.equal(await commentCountOf(), 1);
    assert.equal(await readRaw('socialOut/bob'), null);
  });
});

describe('socialOut/{uid}/comments', () => {
  it('should deny the entry alone (without the comment in the operation)', async () => {
    await assertFails(write('bob', { 'socialOut/bob/comments/c1': { postAuthorUid: 'alice', postId: 'p1' } }));
  });

  it('should deny removing the entry while the comment exists', async () => {
    await seed({ ...seededPost('p1', 1), ...seededComment('bob', 'c1') });
    await assertFails(write('bob', buildMyCommentEntryRemoval('bob', 'c1')));
  });

  it('should deny writing into someone else’s socialOut', async () => {
    await assertFails(write('carol', { ...w42('bob', 'c1'), 'socialOut/bob/comments/c1': { postAuthorUid: 'alice', postId: 'p1' } }));
  });
});

describe('A39/A40: reads', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', 1), ...seededComment('bob', 'c1') });
  });

  const page = (uid: string, limit: number) =>
    db(uid).ref('comments/alice/p1').orderByChild('createdAt').limitToFirst(limit).get();

  it('should accept the query createdAt limitToFirst(30) and deny (51) or no order (V11)', async () => {
    await assertSucceeds(page('alice', 30));
    await assertFails(page('carol', 51));
    await assertFails(db('bob').ref('comments/alice/p1').get());
  });

  it('should accept the "Ver mais" and arrivals queries (startAt + limitToFirst ≤ 50)', async () => {
    await assertSucceeds(
      db('bob').ref('comments/alice/p1').orderByChild('createdAt').startAt(1, 'c1').limitToFirst(32).get(),
    );
    await assertSucceeds(
      db('carol').ref('comments/alice/p1').orderByChild('createdAt').startAt(2).limitToFirst(50).get(),
    );
  });

  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} read the comments page`, async () => {
      await assertSucceeds(page(reader, 30));
    });
  }

  for (const reader of ['eve', 'dave', 'frank', 'erin', 'gina']) {
    it(`should deny ${reader} reading the comments page`, async () => {
      await assertFails(page(reader, 30));
    });
  }

  it('should deny an anonymous reader, ex-Bob and the whole comments/alice node', async () => {
    await assertFails(anonymousDb().ref('comments/alice/p1').orderByChild('createdAt').limitToFirst(30).get());
    await assertFails(db('alice').ref('comments/alice').get());
    await removeContacts('alice', 'bob');
    await assertFails(page('bob', 30));
  });

  it('should let Bob (also ex-Bob) and Carol read a comment by id, and deny Eve', async () => {
    await assertSucceeds(db('carol').ref('comments/alice/p1/c1').get());
    await assertFails(db('eve').ref('comments/alice/p1/c1').get());
    await removeContacts('alice', 'bob');
    await assertSucceeds(db('bob').ref('comments/alice/p1/c1').get());
  });

  it('should let only Alice query posts/alice by lastCommentAt limitToLast(1)', async () => {
    const latest = (uid: string) =>
      db(uid).ref('posts/alice').orderByChild('lastCommentAt').limitToLast(1).get();
    await assertSucceeds(latest('alice'));
    await assertFails(latest('bob'));
    await assertFails(db('alice').ref('posts/alice').orderByChild('lastCommentAt').limitToLast(2).get());
  });
});

describe('W39 and the comments', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', 1), ...seededComment('bob', 'c1') });
  });

  it('should accept W39 of a commented post with comments/alice/p1 = null', async () => {
    await assertSucceeds(write('alice', w39()));
    assert.equal(await readRaw('posts/alice/p1'), null);
    assert.equal(await readRaw('comments/alice/p1'), null);
    // Bob's loose entry stays (harmless; he removes it when he finds it).
    assert.ok(await readRaw('socialOut/bob/comments/c1'));
  });

  it('should deny W39 of a commented post without comments/alice/p1 = null', async () => {
    await assertFails(write('alice', without(w39(), 'comments/alice/p1')));
  });

  it('should accept W39 of a post without comments (null on a missing node)', async () => {
    await seed(seededPost('p2'));
    await assertSucceeds(write('alice', w39('p2')));
  });

  it('should deny Alice deleting comments/alice/p1 with the post still there, and Bob at all', async () => {
    await assertFails(write('alice', { 'comments/alice/p1': null }));
    await assertFails(write('bob', { 'comments/alice/p1': null }));
  });
});

describe('W30 and the comments (BR-SOC-014)', () => {
  const threeComments = [
    { commentId: 'c1', postAuthorUid: 'alice', postId: 'p1', isStillThere: true },
    { commentId: 'c2', postAuthorUid: 'alice', postId: 'p1', isStillThere: true },
    { commentId: 'c3', postAuthorUid: 'alice', postId: 'p1', isStillThere: true },
  ];
  const bobW30 = (writtenComments = threeComments) =>
    buildAccountDeletionUpdate({
      myUid: 'bob',
      myEmail: emailOf('bob'),
      contactUids: ['alice'],
      receivedFromUids: [],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenComments,
      timestamp: NOW,
      counterIncrement: INCREMENT,
    });

  beforeEach(async () => {
    await seed({
      ...seededPost('p1', 4),
      ...seededComment('bob', 'c1'),
      ...seededComment('bob', 'c2'),
      ...seededComment('bob', 'c3'),
      ...seededComment('carol', 'c4'),
    });
  });

  it('should accept Bob’s W30 removing his 3 comments with increment(-3)', async () => {
    await assertSucceeds(write('bob', bobW30()));
    assert.equal(await commentCountOf(), 1);
    assert.equal(await readRaw('comments/alice/p1/c2'), null);
    assert.ok(await readRaw('comments/alice/p1/c4'));
    assert.ok(await readRaw('deletedUsers/bob'));
  });

  it('should deny Bob’s W30 keeping the counter', async () => {
    await assertFails(write('bob', without(bobW30(), 'posts/alice/p1/commentCount')));
  });

  it('should deny Bob’s W30 taking the counter below 0', async () => {
    await seed({ 'posts/alice/p1/commentCount': 2 });
    await assertFails(write('bob', bobW30()));
  });

  it('should deny Bob’s W30 leaving a comment or its socialOut entry (marker)', async () => {
    await assertFails(write('bob', without(bobW30(), 'comments/alice/p1/c3', 'socialOut/bob/comments/c3')));
    await assertFails(write('bob', without(bobW30(), 'socialOut/bob/comments/c3')));
  });

  it('should deny Bob without the marker lowering the counter by 3 while deleting one', async () => {
    await assertFails(
      write('bob', {
        'comments/alice/p1/c1': null,
        'socialOut/bob/comments/c1': null,
        'posts/alice/p1/lastRemovedCommentId': 'c1',
        'posts/alice/p1/commentCount': INCREMENT(-3),
      }),
    );
  });

  it('should deny Bob, with the marker already written, sending −1 on the counter alone', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(write('bob', { 'posts/alice/p1/commentCount': INCREMENT(-1) }));
    assert.equal(await commentCountOf(), 4);
  });

  it('should deny Bob, with the marker already written, deleting his own comment with −2', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(
      write('bob', {
        'comments/alice/p1/c1': null,
        'socialOut/bob/comments/c1': null,
        'posts/alice/p1/lastRemovedCommentId': 'c1',
        'posts/alice/p1/commentCount': INCREMENT(-2),
      }),
    );
  });

  it('should accept Alice’s W30 deleting the comments on her posts', async () => {
    await assertSucceeds(
      write(
        'alice',
        buildAccountDeletionUpdate({
          myUid: 'alice',
          myEmail: emailOf('alice'),
          contactUids: ['bob', 'carol', 'frank', 'erin', 'gina'],
          receivedFromUids: ['dave'],
          sentToUids: [],
          chatIds: [],
          groups: [],
          timestamp: NOW,
        }),
      ),
    );
    assert.equal(await readRaw('comments/alice'), null);
  });

  it('should deny deleting comments/alice without the marker', async () => {
    await assertFails(write('alice', { 'comments/alice': null }));
  });
});
