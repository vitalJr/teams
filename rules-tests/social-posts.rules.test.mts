// STEP-SOC-04 (DM-15, W38/W39/W49): `posts`, `postPhotos`, `postPreviews`,
// `photoCounts`, `feed` and `socialRate/{uid}/post` — photo size and format,
// the 50-photo limit held by the counter, 30 s between posts, feed entries
// only for current contacts and only with the post, only the author deletes,
// reads by BR-SOC-001, the W30 marker (BR-SOC-014) and the V14 probe.
// rules-tests.md §13.4, rules-design §34. Runs ONLY on the emulator:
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
const { buildPostWrite, buildPostDeletion } = await import('../src/lib/posts.ts');

const NOW = { '.sv': 'timestamp' };
const PLUS_ONE = { '.sv': { increment: 1 } };
const MINUS_ONE = { '.sv': { increment: -1 } };

const NAMESPACE = 'demo-teams-social-posts';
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

/** A JPEG data URL with exactly `length` characters (valid base64 alphabet). */
const jpegOfLength = (length: number, prefix = 'data:image/jpeg;base64,') =>
  prefix + 'A'.repeat(length - prefix.length);
const FULL_MAX = jpegOfLength(200000);
const PREVIEW_MAX = jpegOfLength(54639);
const photo = (overrides: Partial<{ fullImage: string; preview: string; width: number; height: number }> = {}) => ({
  fullImage: FULL_MAX,
  preview: PREVIEW_MAX,
  width: 1024,
  height: 768,
  ...overrides,
});

/** A post Alice already has (with or without photo), as the app wrote it. */
const seededPost = (id: string, { withPhoto = false, author = 'alice', readers = ['alice', 'bob', 'carol'] } = {}) => ({
  [`posts/${author}/${id}`]: {
    text: 'Oi',
    ...(withPhoto ? { photo: { width: 10, height: 10 } } : {}),
    createdAt: 1,
    likeCount: 0,
    commentCount: 0,
  },
  ...(withPhoto
    ? {
        [`postPhotos/${author}/${id}`]: jpegOfLength(100),
        [`postPreviews/${author}/${id}`]: { image: jpegOfLength(50), createdAt: 1 },
      }
    : {}),
  ...Object.fromEntries(readers.map(reader => [`feed/${reader}/${id}`, { authorUid: author, createdAt: 1 }])),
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

/** W38 as the app builds it (src/lib/posts.ts). */
const w38 = (
  id: string,
  { author = 'alice', text = 'Praia hoje', withPhoto = false, readers = ['bob', 'carol'], photoOverrides = {} } = {},
) =>
  buildPostWrite({
    authorUid: author,
    postId: id,
    text,
    photo: withPhoto ? photo(photoOverrides) : undefined,
    readerUids: readers,
    timestamp: NOW,
    countIncrement: PLUS_ONE,
  });
const w39 = (id: string, { withPhoto = false, readers = ['bob', 'carol'] } = {}) =>
  buildPostDeletion({
    authorUid: 'alice',
    post: { id, photo: withPhoto ? { width: 10, height: 10 } : undefined },
    readerUids: readers,
    timestamp: NOW,
    countDecrement: MINUS_ONE,
  });
const write = (uid: string, changes: Record<string, unknown>) => db(uid).ref().update(changes);
const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const withPost = (changes: Record<string, unknown>, id: string, fields: Record<string, unknown>) => ({
  ...changes,
  [`posts/alice/${id}`]: { ...(changes[`posts/alice/${id}`] as Record<string, unknown>), ...fields },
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

describe('W38: publishing', () => {
  it('should accept a text-only post with the fan-out to Bob and Carol', async () => {
    await assertSucceeds(write('alice', w38('p1')));
    assert.equal(((await readRaw('posts/alice/p1')) as { text: string }).text, 'Praia hoje');
    for (const reader of ['alice', 'bob', 'carol']) {
      assert.equal(((await readRaw(`feed/${reader}/p1`)) as { authorUid: string }).authorUid, 'alice', reader);
    }
    assert.equal(await readRaw('photoCounts/alice'), null);
  });

  it('should accept a post with a photo at the limits (full 200.000, preview 54.639) and count 0 → 1', async () => {
    await assertSucceeds(write('alice', w38('p1', { withPhoto: true })));
    assert.equal(((await readRaw('photoCounts/alice')) as { count: number }).count, 1);
    assert.equal(((await readRaw('postPhotos/alice/p1')) as string).length, 200000);
  });

  it('should accept a photo-only post (no text)', async () => {
    await assertSucceeds(write('alice', w38('p1', { withPhoto: true, text: '' })));
  });

  it('should deny a post without text and without photo', async () => {
    await assertFails(write('alice', w38('p1', { text: '' })));
  });

  it('should deny a text with 1001 characters and a text with a space at the end', async () => {
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { text: 'a'.repeat(1001) })));
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { text: 'oi ' })));
  });

  it('should accept a text with exactly 1000 characters', async () => {
    await assertSucceeds(write('alice', w38('p1', { text: 'a'.repeat(1000) })));
  });

  it('should deny counters other than 0, a createdAt from the client and an extra field', async () => {
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { likeCount: 1 })));
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { commentCount: 2 })));
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { createdAt: Date.now() })));
    await assertFails(write('alice', withPost(w38('p1'), 'p1', { authorName: 'alice' })));
  });

  it('should deny a full photo with 200.001 and a preview with 54.640 characters', async () => {
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { fullImage: jpegOfLength(200001) } })));
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { preview: jpegOfLength(54640) } })));
  });

  it('should deny a PNG prefix and a character outside base64', async () => {
    const png = jpegOfLength(1000, 'data:image/png;base64,');
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { fullImage: png } })));
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { preview: png } })));
    const invalid = 'data:image/jpeg;base64,abc$def';
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { fullImage: invalid } })));
    await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { preview: invalid } })));
  });

  it('should deny a width of 1025, 0 or 1.5', async () => {
    for (const width of [1025, 0, 1.5]) {
      await assertFails(write('alice', w38('p1', { withPhoto: true, photoOverrides: { width } })), String(width));
    }
  });

  it('should deny photo without postPhotos, postPhotos without photo and a photo without postPreviews', async () => {
    const full = w38('p1', { withPhoto: true });
    await assertFails(write('alice', without(full, 'postPhotos/alice/p1', 'postPreviews/alice/p1')));
    const { photo: _photo, ...postWithoutPhoto } = full['posts/alice/p1'] as Record<string, unknown>;
    await assertFails(write('alice', { ...without(full, 'postPreviews/alice/p1'), 'posts/alice/p1': postWithoutPhoto }));
    await assertFails(write('alice', without(full, 'postPreviews/alice/p1')));
  });

  it('should deny a photo without photoCounts, with count +2 and with lastPostId of another post', async () => {
    const full = w38('p1', { withPhoto: true });
    await assertFails(
      write('alice', without(full, 'photoCounts/alice/count', 'photoCounts/alice/lastPostId', 'photoCounts/alice/updatedAt')),
    );
    await assertFails(write('alice', { ...full, 'photoCounts/alice/count': { '.sv': { increment: 2 } } }));
    await assertFails(write('alice', { ...full, 'photoCounts/alice/lastPostId': 'p2' }));
  });

  it('should deny reusing the last photo id (lastPostId already p1) without writing photoCounts', async () => {
    await seed({ 'photoCounts/alice': { count: 3, lastPostId: 'p1', updatedAt: 1 } });
    const full = w38('p1', { withPhoto: true });
    await assertFails(
      write('alice', without(full, 'photoCounts/alice/count', 'photoCounts/alice/lastPostId', 'photoCounts/alice/updatedAt')),
    );
  });

  it('should deny a post with photo when the counter is at 50, and accept a text-only post', async () => {
    await seed({ 'photoCounts/alice': { count: 50, lastPostId: 'old', updatedAt: 1 } });
    await assertFails(write('alice', w38('p1', { withPhoto: true })));
    await assertSucceeds(write('alice', w38('p2')));
  });

  it('should accept a photo when the counter is at 49 (the 50th)', async () => {
    await seed({ 'photoCounts/alice': { count: 49, lastPostId: 'old', updatedAt: 1 } });
    await assertSucceeds(write('alice', w38('p1', { withPhoto: true })));
    assert.equal(((await readRaw('photoCounts/alice')) as { count: number }).count, 50);
  });

  it('should deny two posts in one operation', async () => {
    await assertFails(write('alice', { ...w38('p1'), ...without(w38('p2'), 'socialRate/alice/post') }));
  });

  it('should deny a second post 29 s later and accept it 30 s later', async () => {
    await seed({ 'socialRate/alice/post': { at: Date.now() - 29000, id: 'old' } });
    await assertFails(write('alice', w38('p1')));
    await seed({ 'socialRate/alice/post': { at: Date.now() - 30000, id: 'old' } });
    await assertSucceeds(write('alice', w38('p1')));
  });

  it('should deny a post without socialRate or with the socialRate id of another post (R-SOC-1)', async () => {
    await assertFails(write('alice', without(w38('p1'), 'socialRate/alice/post')));
    await assertFails(write('alice', { ...w38('p1'), 'socialRate/alice/post': { at: NOW, id: 'p2' } }));
  });

  it('should deny recreating a deleted id without writing socialRate (R-SOC-1)', async () => {
    await seed({ 'socialRate/alice/post': { at: Date.now() - 60000, id: 'p1' } });
    await assertFails(write('alice', without(w38('p1'), 'socialRate/alice/post')));
  });

  it('should deny Alice deleting socialRate/alice/post without the marker', async () => {
    await seed({ 'socialRate/alice/post': { at: 1, id: 'old' } });
    await assertFails(db('alice').ref('socialRate/alice/post').remove());
  });

  it('should deny Alice with the marker publishing', async () => {
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(write('alice', w38('p1')));
  });
});

describe('photoCounts', () => {
  it('should deny the counter changed alone (−1 without deleting a photo, +1 without a photo)', async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
    await assertFails(db('alice').ref('photoCounts/alice').update({ count: 0, lastPostId: 'p1', updatedAt: NOW }));
    await assertFails(db('alice').ref('photoCounts/alice').update({ count: 2, lastPostId: 'p9', updatedAt: NOW }));
  });

  it('should deny deleting the counter without the marker', async () => {
    await seed({ 'photoCounts/alice': { count: 0, lastPostId: 'p1', updatedAt: 1 } });
    await assertFails(db('alice').ref('photoCounts/alice').remove());
  });

  it('should let only Alice read her counter', async () => {
    await seed({ 'photoCounts/alice': { count: 0, lastPostId: 'p1', updatedAt: 1 } });
    await assertSucceeds(db('alice').ref('photoCounts/alice').get());
    await assertFails(db('bob').ref('photoCounts/alice').get());
  });
});

describe('writing on someone else’s posts', () => {
  it('should deny Bob or Eve writing posts, postPhotos, postPreviews or photoCounts of Alice', async () => {
    for (const writer of ['bob', 'eve']) {
      const changes = w38('p1', { author: 'alice', withPhoto: true });
      await assertFails(write(writer, changes), writer);
      await assertFails(db(writer).ref('postPhotos/alice/p1').set(jpegOfLength(100)), writer);
      await assertFails(db(writer).ref('postPreviews/alice/p1').set({ image: jpegOfLength(50), createdAt: NOW }), writer);
      await assertFails(db(writer).ref('photoCounts/alice').set({ count: 0, lastPostId: 'p1', updatedAt: NOW }), writer);
    }
  });

  it('should deny Alice editing text, photo or createdAt of an existing post (S-SOC-3)', async () => {
    await seed(seededPost('p1', { withPhoto: true }));
    await assertFails(db('alice').ref('posts/alice/p1/text').set('Outro'));
    await assertFails(db('alice').ref('posts/alice/p1/photo/width').set(20));
    await assertFails(db('alice').ref('posts/alice/p1/createdAt').set(NOW));
  });
});

describe('W39: deleting', () => {
  it('should accept the author deleting a post with photo (count −1)', async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
    await assertSucceeds(write('alice', w39('p1', { withPhoto: true })));
    assert.equal(await readRaw('posts/alice/p1'), null);
    assert.equal(await readRaw('postPhotos/alice/p1'), null);
    assert.equal(await readRaw('feed/bob/p1'), null);
    assert.equal(((await readRaw('photoCounts/alice')) as { count: number }).count, 0);
  });

  it('should accept the author deleting a post without photo', async () => {
    await seed(seededPost('p1'));
    await assertSucceeds(write('alice', w39('p1')));
  });

  it('should accept deleting an older photo post (lastPostId of another post)', async () => {
    await seed({
      ...seededPost('p1', { withPhoto: true }),
      ...seededPost('p2', { withPhoto: true }),
      'photoCounts/alice': { count: 2, lastPostId: 'p2', updatedAt: 1 },
    });
    await assertSucceeds(write('alice', w39('p1', { withPhoto: true })));
    assert.equal(((await readRaw('photoCounts/alice')) as { count: number }).count, 1);
  });

  it('should deny deleting leaving likes, comments, the photo or the preview', async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
    await assertFails(write('alice', without(w39('p1', { withPhoto: true }), 'postPhotos/alice/p1')));
    await assertFails(write('alice', without(w39('p1', { withPhoto: true }), 'postPreviews/alice/p1')));
    // Since SOC-05 the app's W39 deletes the likes; leaving them out is denied.
    await seed({ 'likes/alice/p1/bob': { authorName: 'bob', createdAt: 1 } });
    await assertFails(write('alice', without(w39('p1', { withPhoto: true }), 'likes/alice/p1')));
    // Since SOC-06 the app's W39 deletes the comments too; leaving them out is denied.
    await seed({ 'likes/alice/p1': null, 'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'bob', text: 'Oi', createdAt: 1 } });
    await assertFails(write('alice', without(w39('p1', { withPhoto: true }), 'comments/alice/p1')));
  });

  it('should deny deleting the photo without −1, even when lastPostId already is the post', async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
    await assertFails(
      write(
        'alice',
        without(w39('p1', { withPhoto: true }), 'photoCounts/alice/count', 'photoCounts/alice/lastPostId', 'photoCounts/alice/updatedAt'),
      ),
    );
  });

  it('should deny deleting the photo while the post exists', async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
    await assertFails(
      write('alice', {
        'postPhotos/alice/p1': null,
        'postPreviews/alice/p1': null,
        'photoCounts/alice/count': MINUS_ONE,
        'photoCounts/alice/lastPostId': 'p1',
        'photoCounts/alice/updatedAt': NOW,
      }),
    );
  });

  it('should deny Bob deleting Alice’s post', async () => {
    await seed(seededPost('p1'));
    await assertFails(db('bob').ref('posts/alice/p1').remove());
  });

  it('should accept deleting a post that no longer exists (D-SOC-10)', async () => {
    await assertSucceeds(write('alice', w39('p1')));
  });
});

describe('feed (BR-SOC-006)', () => {
  it('should accept feed/bob/p by Alice with the post and deny it afterwards', async () => {
    await assertSucceeds(write('alice', w38('p1', { readers: ['bob'] })));
    await assertFails(db('alice').ref('feed/carol/p1').set({ authorUid: 'alice', createdAt: NOW }));
  });

  for (const reader of ['eve', 'dave', 'frank', 'erin']) {
    it(`should deny a feed entry for ${reader} in the post operation`, async () => {
      await assertFails(write('alice', w38('p1', { readers: ['bob', reader] })));
    });
  }

  it('should deny authorUid of someone else and Bob creating feed/carol/p', async () => {
    const changes = w38('p1');
    await assertFails(write('alice', { ...changes, 'feed/bob/p1': { authorUid: 'bob', createdAt: NOW } }));
    await seed(seededPost('p2', { readers: [] }));
    await assertFails(db('bob').ref('feed/carol/p2').set({ authorUid: 'bob', createdAt: NOW }));
  });

  it('should let Bob delete his own entry (W49), even of an existing post', async () => {
    await seed(seededPost('p1'));
    await assertSucceeds(db('bob').ref('feed/bob/p1').remove());
  });

  it('should let Alice delete feed/bob/p only with the post deleted in the operation', async () => {
    await seed(seededPost('p1'));
    await assertFails(db('alice').ref('feed/bob/p1').remove());
    await assertSucceeds(write('alice', { 'posts/alice/p1': null, 'feed/bob/p1': null }));
  });

  it('should let Bob read his feed and deny Alice reading it', async () => {
    await seed(seededPost('p1'));
    await assertSucceeds(db('bob').ref('feed/bob').orderByChild('createdAt').limitToLast(20).get());
    await assertFails(db('alice').ref('feed/bob').get());
  });

  it('should let the reader delete the whole list', async () => {
    await seed(seededPost('p1'));
    await assertSucceeds(db('bob').ref('feed/bob').remove());
  });
});

describe('reads (BR-SOC-001 matrix)', () => {
  beforeEach(async () => {
    await seed({ ...seededPost('p1', { withPhoto: true }), 'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 } });
  });

  const postsQuery = (uid: string, limit = 20) =>
    db(uid).ref('posts/alice').orderByChild('createdAt').limitToLast(limit).get();
  const previewsQuery = (uid: string, limit = 12) =>
    db(uid).ref('postPreviews/alice').orderByChild('createdAt').limitToLast(limit).get();

  for (const reader of ['alice', 'bob', 'carol']) {
    it(`should let ${reader} read posts (query and by id), previews and the full photo by id`, async () => {
      await assertSucceeds(postsQuery(reader));
      await assertSucceeds(db(reader).ref('posts/alice/p1').get());
      await assertSucceeds(previewsQuery(reader));
      await assertSucceeds(db(reader).ref('postPreviews/alice/p1').get());
      await assertSucceeds(db(reader).ref('postPhotos/alice/p1').get());
    });
  }

  for (const reader of ['dave', 'eve', 'frank', 'erin']) {
    it(`should deny ${reader} every read of Alice’s posts`, async () => {
      await assertFails(postsQuery(reader));
      await assertFails(db(reader).ref('posts/alice/p1').get());
      await assertFails(previewsQuery(reader));
      await assertFails(db(reader).ref('postPreviews/alice/p1').get());
      await assertFails(db(reader).ref('postPhotos/alice/p1').get());
    });
  }

  it('should deny an anonymous reader, a one-sided contact and ex-Bob', async () => {
    await assertFails(anonymousDb().ref('posts/alice/p1').get());
    await seed({ 'contacts/eve/alice': entry('alice') });
    await assertFails(db('eve').ref('posts/alice/p1').get());
    await seed({ 'contacts/bob/alice': null, 'contacts/alice/bob': null });
    await assertFails(db('bob').ref('posts/alice/p1').get());
  });

  it('should deny Alice with her own marker and Bob with a marker', async () => {
    await seed({ 'deletedUsers/bob': { deletedAt: 5 } });
    await assertFails(db('bob').ref('posts/alice/p1').get());
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(db('alice').ref('posts/alice/p1').get());
  });

  it('should deny a posts list without orderByChild, with limitToLast(51) and without a limit', async () => {
    await assertFails(db('bob').ref('posts/alice').limitToLast(20).get());
    await assertFails(postsQuery('bob', 51));
    await assertFails(db('bob').ref('posts/alice').orderByChild('createdAt').get());
  });

  it('should accept previews limitToLast(12) and deny (25) and no order', async () => {
    await assertSucceeds(previewsQuery('bob', 12));
    await assertFails(previewsQuery('bob', 25));
    await assertFails(db('bob').ref('postPreviews/alice').limitToLast(12).get());
  });

  it('should deny the postPhotos list to anyone', async () => {
    for (const reader of ['alice', 'bob']) {
      await assertFails(db(reader).ref('postPhotos/alice').get(), reader);
    }
  });

  it('should cancel Bob’s open listener on a post by id when Alice removes him (W8, V5/V10)', async () => {
    const errors: Error[] = [];
    const reference = db('bob').ref('posts/alice/p1');
    await new Promise<void>(resolve => {
      reference.on('value', () => resolve(), (error: Error) => errors.push(error));
    });
    await db('alice').ref().update({ 'contacts/alice/bob': null, 'contacts/bob/alice': null });
    await new Promise(resolve => setTimeout(resolve, 500));
    reference.off();
    assert.equal(errors.length, 1);
  });
});

describe('W30 with posts (BR-SOC-014)', () => {
  const aliceW30 = (contactUids: readonly string[] = ['bob', 'carol']) =>
    buildAccountDeletionUpdate({
      myUid: 'alice',
      myEmail: emailOf('alice'),
      contactUids,
      receivedFromUids: ['dave'],
      sentToUids: [],
      chatIds: [],
      groups: [],
      timestamp: NOW,
    });

  beforeEach(async () => {
    await seed({
      ...seededPost('p1', { withPhoto: true }),
      ...seededPost('pb', { author: 'bob', readers: ['bob', 'alice'] }),
      'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 },
      'socialRate/alice/post': { at: 1, id: 'p1' },
    });
  });

  it('should delete posts, photos, previews, counter and her own feed, leaving the entries in the contacts’ feeds', async () => {
    await assertSucceeds(write('alice', aliceW30()));
    for (const path of ['posts/alice', 'postPhotos/alice', 'postPreviews/alice', 'photoCounts/alice', 'feed/alice']) {
      assert.equal(await readRaw(path), null, path);
    }
    assert.ok(await readRaw('feed/bob/p1'));
    assert.ok(await readRaw('deletedUsers/alice'));
  });

  for (const node of ['posts', 'postPhotos', 'postPreviews', 'photoCounts', 'feed']) {
    it(`should deny W30 without ${node}/alice = null`, async () => {
      await assertFails(write('alice', without(aliceW30(), `${node}/alice`)));
    });
  }
});

describe('V14: fan-out of 500 and a heavy W30 (measured)', () => {
  const CONTACT_COUNT = 500;
  const PHOTO_POSTS = 50;
  const WRITTEN_SCRAPS = 2000;
  const contactUid = (index: number) => `c${String(index).padStart(3, '0')}`;
  const contactIds = Array.from({ length: CONTACT_COUNT }, (_unused, index) => contactUid(index));

  beforeEach(async () => {
    const world: Record<string, unknown> = {};
    for (const contact of contactIds) {
      Object.assign(world, mutualContacts('alice', contact));
    }
    await seed(world);
  });

  it('should accept a post with photo fanned out to 500 contacts', async () => {
    const startedAt = performance.now();
    await assertSucceeds(write('alice', w38('p1', { withPhoto: true, readers: contactIds })));
    const elapsed = Math.round(performance.now() - startedAt);
    console.log(`V14 fan-out: ${CONTACT_COUNT + 1} feed entries + photo in ${elapsed} ms`);
    assert.ok(await readRaw(`feed/${contactUid(499)}/p1`));
  });

  it('should accept W30 with 50 photo posts and 500 contacts, without their feed entries', async () => {
    const posts: Record<string, unknown> = {};
    for (let index = 0; index < PHOTO_POSTS; index++) {
      Object.assign(posts, seededPost(`p${index}`, { withPhoto: true, readers: ['alice'] }));
      posts[`postPhotos/alice/p${index}`] = FULL_MAX;
      posts[`postPreviews/alice/p${index}`] = { image: PREVIEW_MAX, createdAt: 1 };
    }
    posts['photoCounts/alice'] = { count: PHOTO_POSTS, lastPostId: 'p49', updatedAt: 1 };
    // What exists today of "written on others" (SOC-02): 2.000 scraps on Bob's profile.
    const writtenScraps = Array.from({ length: WRITTEN_SCRAPS }, (_unused, index) => ({
      scrapId: `s${index}`,
      ownerUid: 'bob',
    }));
    for (const { scrapId } of writtenScraps) {
      posts[`scraps/bob/${scrapId}`] = { authorUid: 'alice', authorName: 'alice', text: 'Oi', createdAt: 1 };
      posts[`socialOut/alice/scraps/${scrapId}`] = { ownerUid: 'bob' };
    }
    await seed(posts);
    const changes = buildAccountDeletionUpdate({
      myUid: 'alice',
      myEmail: emailOf('alice'),
      contactUids: [...contactIds, 'bob', 'carol'],
      receivedFromUids: ['dave'],
      sentToUids: [],
      chatIds: [],
      groups: [],
      writtenScraps,
      timestamp: NOW,
    });
    const startedAt = performance.now();
    await assertSucceeds(write('alice', changes));
    const elapsed = Math.round(performance.now() - startedAt);
    console.log(
      `V14 W30: ${Object.keys(changes).length} paths (${PHOTO_POSTS} photos, ${CONTACT_COUNT} contacts, ${WRITTEN_SCRAPS} written scraps) in ${elapsed} ms`,
    );
    assert.equal(await readRaw('postPhotos/alice'), null);
    assert.equal(await readRaw('socialOut/alice'), null);
  });
});
