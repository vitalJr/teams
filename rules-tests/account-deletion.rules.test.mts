// STEP-DEL-02 (DM-14, W30): deleting my own account in one operation, with
// the marker only together with the clean-up (rules-tests.md §11.2,
// rules-design §27). Own emulator namespace, same database.rules.json
// (rules-design §17). Runs ONLY on the emulator:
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
const INC = { '.sv': { increment: 1 } };

const NAMESPACE = 'demo-teams-account-deletion';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

let env: RulesTestEnvironment;

/** Every account signs in as `{uid}@x.com` (the marker `.validate` uses `auth.token.email`). */
const emailOf = (uid: string) => `${uid}@x.com`;
const emailKeyOf = (uid: string) => `${uid}@x,com`;
const db = (uid: string, email = emailOf(uid)) =>
  env.authenticatedContext(uid, { email }).database(DB_URL);
const chatIdOf = (first: string, second: string) =>
  first < second ? `${first}_${second}` : `${second}_${first}`;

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

const AB = chatIdOf('alice', 'bob');
const AE = chatIdOf('alice', 'erin');
const AF = chatIdOf('alice', 'frank');
const AG = chatIdOf('alice', 'gina');
/** G1: Alice only admin, Bob (oldest) and Hank. G3: Alice and Bob admins. G4: only Alice active. G2: Alice left. */
const G1 = 'G1aaaaaaaaaaaaaaaaaa';
const G2 = 'G2aaaaaaaaaaaaaaaaaa';
const G3 = 'G3aaaaaaaaaaaaaaaaaa';
const G4 = 'G4aaaaaaaaaaaaaaaaaa';
/** G5: Bob admin, Alice and Hank members (Alice is not an admin there). */
const G5 = 'G5aaaaaaaaaaaaaaaaaa';

const account = (uid: string) => ({
  [`users/${uid}`]: { name: uid, email: emailOf(uid), createdAt: 1 },
  [`publicProfiles/${uid}`]: { name: uid, updatedAt: 1 },
  [`userEmails/${emailKeyOf(uid)}`]: uid,
});
const entry = (uid: string) => ({ name: uid, email: emailOf(uid), createdAt: 1 });
const summaryOf = (peer: string, extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: 'oi',
  lastMessageType: 'text',
  lastSenderUid: 'alice',
  updatedAt: 10,
  unreadCount: 0,
  name: peer,
  email: emailOf(peer),
  ...extra,
});
const groupSummary = (name: string) => ({
  lastMessageId: 'm1',
  lastMessage: 'g',
  lastMessageType: 'text',
  lastSenderUid: 'alice',
  updatedAt: 10,
  unreadCount: 0,
  name,
});
const member = (role: 'admin' | 'member', joinedAt: number, name: string, leftAt?: number) => ({
  role,
  joinedAt,
  name,
  ...(leftAt === undefined ? {} : { leftAt }),
});
const contactNameOf = (index: number) => `u${String(index).padStart(4, '0')}`;

/** "Alice's world" (rules-tests §11) plus `extraContacts` contacts with a 1:1 chat. */
async function seedAliceWorld(extraContacts = 0) {
  const world: Record<string, unknown> = {
    ...['alice', 'bob', 'carol', 'dave', 'erin', 'frank', 'hank'].reduce(
      (all, uid) => ({ ...all, ...account(uid) }),
      {},
    ),
    'contacts/alice/bob': entry('bob'),
    'contacts/bob/alice': entry('alice'),
    'contactRequests/carol/alice': entry('alice'),
    'sentRequests/alice/carol': { email: emailOf('carol'), createdAt: 1 },
    'contactRequests/alice/dave': entry('dave'),
    'sentRequests/dave/alice': { email: emailOf('alice'), createdAt: 1 },
    'blocks/erin/alice': entry('alice'),
    'blocks/alice/frank': entry('frank'),
    'deletedUsers/gina': { deletedAt: 5 },
    // STEP-MUT-01 e PIN-01: mutedAt/pinnedAt nos dois lados; os da Alice saem
    // com o nó (BR-MUT-008, BR-PIN-008), os do Bob ficam.
    [`conversations/alice/${AB}`]: summaryOf('bob', { mutedAt: 4, pinnedAt: 4 }),
    [`conversations/bob/${AB}`]: summaryOf('alice', { archivedAt: 3, clearedAt: 2, mutedAt: 4, pinnedAt: 4 }),
    [`conversations/alice/${AE}`]: summaryOf('erin'),
    [`conversations/erin/${AE}`]: summaryOf('alice'),
    [`conversations/alice/${AF}`]: summaryOf('frank'),
    [`conversations/frank/${AF}`]: summaryOf('alice'),
    [`conversations/alice/${AG}`]: summaryOf('gina'),
    [`messages/${AB}/m1`]: { senderUid: 'alice', type: 'text', text: 'oi', createdAt: 10 },
    [`chatReads/${AB}/alice`]: { lastReadAt: 10 },
    [`typing/${AB}/alice`]: { startedAt: 10, updatedAt: 10 },
    [`hiddenMessages/alice/${AB}/m1`]: true,
    'presence/alice': { lastSeenAt: 5 },
    'privacySettings/alice': { showPresence: true, showReadReceipts: true, updatedAt: 1 },
    'socialProfiles/alice': { mood: 'Feliz', updatedAt: 1 },
    'scraps/alice/s1': { authorUid: 'bob', authorName: 'bob', text: 'Oi', createdAt: 1 },
    'socialOut/bob/scraps/s1': { ownerUid: 'alice' },
    'socialRate/alice/scrap': { at: 1, id: 'sx' },
    'testimonialsPending/alice/bob': { authorName: 'bob', text: 'Oi', createdAt: 1, updatedAt: 1 },
    'socialOut/bob/testimonials/alice': true,
    'testimonialsApproved/alice/carol': { authorName: 'carol', text: 'Oi', createdAt: 1, updatedAt: 1, approvedAt: 2 },
    // STEP-SOC-04: uma postagem com foto; a entrada nas Novidades do Bob fica (BR-SOC-014).
    'posts/alice/p1': { text: 'Oi', photo: { width: 2, height: 2 }, createdAt: 1, likeCount: 1, commentCount: 1 },
    // STEP-SOC-06: Bob comentou a postagem; a entrada solta dele fica (como a da curtida).
    'comments/alice/p1/c1': { authorUid: 'bob', authorName: 'bob', text: 'Oi', createdAt: 1 },
    'socialOut/bob/comments/c1': { postAuthorUid: 'alice', postId: 'p1' },
    // STEP-SOC-05: Bob curtiu a postagem; a entrada solta dele fica (como as das Novidades).
    'likes/alice/p1/bob': { authorName: 'bob', createdAt: 1 },
    'socialOut/bob/likes/p1': { postAuthorUid: 'alice' },
    'postPhotos/alice/p1': 'data:image/jpeg;base64,AAAA',
    'postPreviews/alice/p1': { image: 'data:image/jpeg;base64,AAAA', createdAt: 1 },
    'photoCounts/alice': { count: 1, lastPostId: 'p1', updatedAt: 1 },
    'feed/alice/p1': { authorUid: 'alice', createdAt: 1 },
    'feed/bob/p1': { authorUid: 'alice', createdAt: 1 },
    'socialRate/alice/post': { at: 1, id: 'p1' },
    // STEP-SOC-08: Alice shares visits; Bob visited her (his entry stays, loose)
    // and she visited Bob (her visit and entry go in the W30).
    'visitSettings/alice': { shareVisits: true, updatedAt: 1 },
    'visits/alice/bob': { visitedAt: 1 },
    'socialOut/bob/visits/alice': true,
    'visits/bob/alice': { visitedAt: 1 },
    'socialOut/alice/visits/bob': true,
    // STEP-SOC-09 (Q-SOC-1 = C): Bob reported Alice (the copy goes with
    // reportCopies/alice) and Alice reported Bob (her copy and entry go);
    // both records in `reports` stay.
    'reports/alice/rA': { contentType: 'scrap', reason: 'spam', createdAt: 1 },
    'reportCopies/alice/rA': { reporterUid: 'bob', contentId: 'sA', ownerUid: 'bob', text: 'x' },
    'socialOut/bob/reports/scrap_bob_sA': { authorUid: 'alice', reportId: 'rA' },
    'reports/bob/rB': { contentType: 'scrap', reason: 'other', createdAt: 1 },
    'reportCopies/bob/rB': { reporterUid: 'alice', contentId: 'sB', ownerUid: 'alice', text: 'y' },
    'socialOut/alice/reports/scrap_alice_sB': { authorUid: 'bob', reportId: 'rB' },
    [`chats/${G1}`]: { name: 'G1', createdAt: 1, createdBy: 'alice' },
    [`chatMembers/${G1}/alice`]: member('admin', 3, 'alice'),
    [`chatMembers/${G1}/bob`]: member('member', 1, 'bob'),
    [`chatMembers/${G1}/hank`]: member('member', 2, 'hank'),
    // STEP-MEN-02: a marca "@" de Alice sai com o nó (BR-MEN-011).
    [`conversations/alice/${G1}`]: { ...groupSummary('G1'), lastMentionAt: 5, lastMentionBy: 'bob' },
    [`messages/${G1}/m1`]: { senderUid: 'alice', type: 'text', text: 'g', createdAt: 10 },
    [`chats/${G2}`]: { name: 'G2', createdAt: 1, createdBy: 'bob' },
    [`chatMembers/${G2}/bob`]: member('admin', 1, 'bob'),
    [`chatMembers/${G2}/alice`]: member('member', 2, 'alice', 4),
    [`conversations/alice/${G2}`]: { ...groupSummary('G2'), mutedAt: 4 },
    [`chats/${G3}`]: { name: 'G3', createdAt: 1, createdBy: 'alice' },
    [`chatMembers/${G3}/alice`]: member('admin', 1, 'alice'),
    [`chatMembers/${G3}/bob`]: member('admin', 2, 'bob'),
    [`conversations/alice/${G3}`]: groupSummary('G3'),
    [`chats/${G4}`]: { name: 'G4', createdAt: 1, createdBy: 'alice' },
    [`chatMembers/${G4}/alice`]: member('admin', 1, 'alice'),
    [`chatMembers/${G4}/bob`]: member('member', 2, 'bob', 3),
    [`conversations/alice/${G4}`]: groupSummary('G4'),
    [`chats/${G5}`]: { name: 'G5', createdAt: 1, createdBy: 'bob' },
    [`chatMembers/${G5}/bob`]: member('admin', 1, 'bob'),
    [`chatMembers/${G5}/alice`]: member('member', 2, 'alice'),
    [`chatMembers/${G5}/hank`]: member('member', 3, 'hank'),
    [`conversations/alice/${G5}`]: groupSummary('G5'),
  };
  for (let index = 0; index < extraContacts; index++) {
    const contact = contactNameOf(index);
    const chat = chatIdOf('alice', contact);
    world[`contacts/alice/${contact}`] = entry(contact);
    world[`contacts/${contact}/alice`] = entry('alice');
    world[`conversations/alice/${chat}`] = summaryOf(contact);
    world[`conversations/${contact}/${chat}`] = summaryOf('alice');
  }
  await seed(world);
}

/** W30 exactly as the app writes it for Alice's world (write-sets "Exclusão de conta"). */
function w30(extraContacts = 0): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    'users/alice': null,
    'publicProfiles/alice': null,
    [`userEmails/${emailKeyOf('alice')}`]: null,
    'contacts/alice': null,
    'contactRequests/alice': null,
    'sentRequests/alice': null,
    'blocks/alice': null,
    'conversations/alice': null,
    'hiddenMessages/alice': null,
    'presence/alice': null,
    'privacySettings/alice': null,
    'socialProfiles/alice': null,
    'scraps/alice': null,
    'socialRate/alice': null,
    'testimonialsPending/alice': null,
    'testimonialsApproved/alice': null,
    'posts/alice': null,
    'postPhotos/alice': null,
    'postPreviews/alice': null,
    'photoCounts/alice': null,
    'feed/alice': null,
    'likes/alice': null,
    'comments/alice': null,
    'visitSettings/alice': null,
    'visits/alice': null,
    'visits/bob/alice': null,
    'socialOut/alice/visits/bob': null,
    'reportCopies/alice': null,
    'reportCopies/bob/rB': null,
    'socialOut/alice/reports/scrap_alice_sB': null,
    'contacts/bob/alice': null,
    'sentRequests/dave/alice': null,
    'contactRequests/carol/alice': null,
    [`conversations/bob/${AB}/name`]: null,
    [`conversations/bob/${AB}/email`]: null,
    [`conversations/erin/${AE}/name`]: null,
    [`conversations/erin/${AE}/email`]: null,
    [`conversations/frank/${AF}/name`]: null,
    [`conversations/frank/${AF}/email`]: null,
    [`conversations/gina/${AG}/name`]: null,
    [`conversations/gina/${AG}/email`]: null,
    'deletedUsers/alice': { deletedAt: NOW },
  };
  for (const chat of [AB, AE, AF, AG, G1, G2, G3, G4, G5]) {
    changes[`chatReads/${chat}/alice`] = null;
    changes[`typing/${chat}/alice`] = null;
  }
  for (const group of [G1, G3, G4, G5]) {
    changes[`chatMembers/${group}/alice/leftAt`] = NOW;
    changes[`chatMembers/${group}/alice/name`] = null;
  }
  changes[`chatMembers/${G2}/alice/name`] = null;
  // S-DEL-5: only G1 needs a new admin (Bob, the oldest active member).
  changes[`chatMembers/${G1}/bob/role`] = 'admin';
  for (let index = 0; index < extraContacts; index++) {
    const contact = contactNameOf(index);
    const chat = chatIdOf('alice', contact);
    changes[`contacts/${contact}/alice`] = null;
    changes[`conversations/${contact}/${chat}/name`] = null;
    changes[`conversations/${contact}/${chat}/email`] = null;
    changes[`chatReads/${chat}/alice`] = null;
    changes[`typing/${chat}/alice`] = null;
  }
  return changes;
}

/** Children of a node, as raw values (rules disabled). */
async function childrenOf(path: string): Promise<Record<string, Record<string, unknown>>> {
  return ((await readRaw(path)) ?? {}) as Record<string, Record<string, unknown>>;
}

/**
 * The W30 the app builds (src/lib/account-deletion.ts), from the lists as they
 * are now in the emulator (write-sets "Ordem no app", step 2).
 */
async function appW30(): Promise<Record<string, unknown>> {
  const chatIds = Object.keys(await childrenOf('conversations/alice'));
  const groups = [];
  for (const groupId of chatIds.filter(chatId => !chatId.includes('_'))) {
    const members = Object.entries(await childrenOf(`chatMembers/${groupId}`)).map(([id, value]) => ({
      id,
      role: value.role as 'admin' | 'member',
      joinedAt: value.joinedAt as number,
      leftAt: value.leftAt as number | undefined,
    }));
    const me = members.find(memberRecord => memberRecord.id === 'alice');
    if (me !== undefined) {
      groups.push(
        me.leftAt === undefined
          ? { groupId, status: 'active' as const, members }
          : { groupId, status: 'left' as const },
      );
    }
  }
  return buildAccountDeletionUpdate({
    myUid: 'alice',
    myEmail: emailOf('alice'),
    contactUids: Object.keys(await childrenOf('contacts/alice')),
    receivedFromUids: Object.keys(await childrenOf('contactRequests/alice')),
    sentToUids: Object.keys(await childrenOf('sentRequests/alice')),
    chatIds,
    groups,
    visitedOwnerUids: Object.keys(await childrenOf('socialOut/alice/visits')),
    myReports: Object.entries(await childrenOf('socialOut/alice/reports')).map(([contentKey, value]) => ({
      contentKey,
      authorUid: value.authorUid as string,
      reportId: value.reportId as string,
    })),
    timestamp: NOW,
  });
}

const without = (changes: Record<string, unknown>, ...paths: string[]) => {
  const copy = { ...changes };
  for (const path of paths) {
    delete copy[path];
  }
  return copy;
};
const deleteAlice = (changes = w30()) => db('alice').ref().update(changes);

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
  await seedAliceWorld();
});

describe('W30: the whole deletion', () => {
  it('should delete, anonymize, leave the groups and promote in one operation', async () => {
    await assertSucceeds(deleteAlice());
    assert.ok(await readRaw('deletedUsers/alice'));
    for (const path of ['users/alice', 'contacts/alice', 'conversations/alice', 'blocks/alice', 'contacts/bob/alice']) {
      assert.equal(await readRaw(path), null, path);
    }
    assert.equal(await readRaw(`conversations/bob/${AB}/name`), null);
    assert.equal(await readRaw(`conversations/bob/${AB}/email`), null);
    assert.equal(await readRaw(`conversations/bob/${AB}/lastMessage`), 'oi');
    assert.equal(await readRaw(`conversations/bob/${AB}/mutedAt`), 4);
    assert.equal(await readRaw(`conversations/bob/${AB}/pinnedAt`), 4);
    assert.equal(await readRaw(`conversations/alice/${G1}/lastMentionAt`), null);
    assert.equal(await readRaw(`chatMembers/${G1}/bob/role`), 'admin');
    assert.ok(await readRaw(`chatMembers/${G1}/alice/leftAt`));
    assert.equal(await readRaw(`chatMembers/${G1}/alice/name`), null);
    assert.equal(await readRaw(`chatMembers/${G2}/alice/name`), null);
    assert.equal(await readRaw(`typing/${AB}/alice`), null);
    // Erin's block is not reachable by Alice: lazy clean-up (BR-DEL-007).
    assert.ok(await readRaw('blocks/erin/alice'));
    // Bob's feed entry of Alice's post stays: the post is gone and W49 cleans it.
    assert.equal(await readRaw('posts/alice'), null);
    assert.ok(await readRaw('feed/bob/p1'));
  });

  it('should allow the W30 built by the app (buildAccountDeletionUpdate), the same as the hand-written one', async () => {
    const built = await appW30();
    assert.deepEqual(built, w30());
    await assertSucceeds(deleteAlice(built));
    assert.ok(await readRaw('deletedUsers/alice'));
    assert.equal(await readRaw(`chatMembers/${G1}/bob/role`), 'admin');
  });

  it('should not promote anyone in G3 (another active admin) nor in G4 (Alice only active)', async () => {
    await assertSucceeds(deleteAlice());
    assert.equal(await readRaw(`chatMembers/${G3}/bob/role`), 'admin');
    assert.equal(await readRaw(`chatMembers/${G4}/bob/role`), 'member');
  });

  it('should accept 500 contacts with chats in one operation', async () => {
    await seedAliceWorld(500);
    await assertSucceeds(deleteAlice(w30(500)));
  });

  for (const ownList of [
    'users/alice',
    'publicProfiles/alice',
    `userEmails/${emailKeyOf('alice')}`,
    'contacts/alice',
    'contactRequests/alice',
    'sentRequests/alice',
    'blocks/alice',
    'conversations/alice',
    'hiddenMessages/alice',
    'presence/alice',
    'privacySettings/alice',
    'socialProfiles/alice',
    'scraps/alice',
    'socialRate/alice',
    'testimonialsPending/alice',
    'testimonialsApproved/alice',
    'posts/alice',
    'postPhotos/alice',
    'postPreviews/alice',
    'photoCounts/alice',
    'feed/alice',
    'likes/alice',
    'comments/alice',
    'visitSettings/alice',
    'visits/alice',
    'reportCopies/alice',
  ]) {
    it(`should deny the marker when ${ownList} is left behind`, async () => {
      await assertFails(deleteAlice(without(w30(), ownList)));
    });
  }

  it('should deny the marker when a visit Alice made is left behind (STEP-SOC-08)', async () => {
    await assertFails(deleteAlice(without(w30(), 'visits/bob/alice', 'socialOut/alice/visits/bob')));
  });

  it('should deny the marker when the copy of a report Alice made is left behind (STEP-SOC-09)', async () => {
    await assertFails(deleteAlice(without(w30(), 'reportCopies/bob/rB', 'socialOut/alice/reports/scrap_alice_sB')));
    await assertFails(deleteAlice(without(w30(), 'reportCopies/bob/rB')));
  });

  it('should keep both report records with only type, reason and date (Q-SOC-1 = C)', async () => {
    await assertSucceeds(deleteAlice());
    assert.deepEqual(await readRaw('reports/alice/rA'), { contentType: 'scrap', reason: 'spam', createdAt: 1 });
    assert.deepEqual(await readRaw('reports/bob/rB'), { contentType: 'scrap', reason: 'other', createdAt: 1 });
    assert.equal(await readRaw('reportCopies/alice'), null);
    assert.equal(await readRaw('reportCopies/bob/rB'), null);
  });

  it('should deny the marker alone, without the clean-up', async () => {
    await assertFails(db('alice').ref('deletedUsers/alice').set({ deletedAt: NOW }));
  });

  it('should deny a marker with an extra field or a client deletedAt', async () => {
    await assertFails(deleteAlice({ ...w30(), 'deletedUsers/alice': { deletedAt: NOW, reason: 'x' } }));
    await assertFails(deleteAlice({ ...w30(), 'deletedUsers/alice': { deletedAt: 123 } }));
  });
});

describe('W30: who can write the marker', () => {
  it('should deny Eve marking Alice and Bob marking Eve', async () => {
    await assertFails(db('eve').ref('deletedUsers/alice').set({ deletedAt: NOW }));
    await assertFails(db('bob').ref('deletedUsers/eve').set({ deletedAt: NOW }));
  });

  it('should deny Alice removing or rewriting her marker after W30', async () => {
    await assertSucceeds(deleteAlice());
    await assertFails(db('alice').ref('deletedUsers/alice').remove());
    await assertFails(db('alice').ref('deletedUsers/alice').set({ deletedAt: NOW }));
  });

  for (const ownList of ['contacts/alice', 'conversations/alice', 'contactRequests/alice', 'sentRequests/alice', 'blocks/alice']) {
    it(`should deny removing the whole ${ownList} without the marker in the operation`, async () => {
      await assertFails(db('alice').ref().update({ [ownList]: null }));
    });
  }
});

describe('W30: the 1:1 summaries of the others', () => {
  it("should deny anonymizing Erin's summary (she blocked Alice) without the marker", async () => {
    await assertFails(db('alice').ref().update({ [`conversations/erin/${AE}/name`]: null }));
  });

  it("should anonymize Erin's and Frank's summaries (blocks both ways) with the marker", async () => {
    await assertSucceeds(deleteAlice());
    assert.equal(await readRaw(`conversations/erin/${AE}/name`), null);
    assert.equal(await readRaw(`conversations/frank/${AF}/email`), null);
  });

  it("should accept nulls on Gina's missing summary with the marker (V8) and deny them without", async () => {
    await assertFails(
      db('alice').ref().update({
        [`conversations/gina/${AG}/name`]: null,
        [`conversations/gina/${AG}/email`]: null,
      }),
    );
    await assertSucceeds(deleteAlice());
  });

  it("should deny W30 deleting Bob's whole summary", async () => {
    const changes = without(w30(), `conversations/bob/${AB}/name`, `conversations/bob/${AB}/email`);
    changes[`conversations/bob/${AB}`] = null;
    await assertFails(deleteAlice(changes));
  });

  it("should deny W30 changing Bob's unreadCount, archivedAt, clearedAt, mutedAt or pinnedAt", async () => {
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/pinnedAt`]: null }));
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/mutedAt`]: null }));
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/unreadCount`]: 5 }));
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/archivedAt`]: NOW }));
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/clearedAt`]: NOW }));
  });

  // Only a name different from users/alice is denied: the current name passes
  // the normal send branch («ALIVE» reads the old state). Reported to the data
  // architect (rules-tests §11.2 lists any name as denied).
  it("should deny W30 writing another name into Bob's summary", async () => {
    await assertFails(deleteAlice({ ...w30(), [`conversations/bob/${AB}/name`]: 'Someone else' }));
  });

  it("should deny Eve, with her own marker, removing the name of Bob's summary with Alice", async () => {
    await seed({ ...account('eve') });
    await assertFails(
      db('eve').ref().update({
        'users/eve': null,
        'publicProfiles/eve': null,
        [`userEmails/${emailKeyOf('eve')}`]: null,
        [`conversations/bob/${AB}/name`]: null,
        'deletedUsers/eve': { deletedAt: NOW },
      }),
    );
  });
});

describe('W30: the groups', () => {
  it('should deny promoting a member who already left', async () => {
    await assertFails(deleteAlice({ ...w30(), [`chatMembers/${G4}/bob/role`]: 'admin' }));
  });

  it('should deny promoting in a group where Alice is not an admin', async () => {
    await assertFails(deleteAlice({ ...w30(), [`chatMembers/${G5}/hank/role`]: 'admin' }));
  });

  // In G1 Alice is an active admin, and an admin may set a member's leftAt
  // (W22) in the old state: only a non-admin is denied. Reported to the data
  // architect (rules-tests §11.2 lists Hank's leftAt in W30 as denied).
  it("should deny setting another member's leftAt (Hank) where Alice is not an admin", async () => {
    await assertFails(deleteAlice({ ...w30(), [`chatMembers/${G5}/hank/leftAt`]: NOW }));
  });
});

describe('after W30', () => {
  beforeEach(async () => {
    await assertSucceeds(deleteAlice());
  });

  it('should let Alice read only her own marker', async () => {
    await assertSucceeds(db('alice').ref('deletedUsers/alice').get());
    await assertFails(db('alice').ref(`messages/${AB}`).orderByChild('createdAt').limitToLast(50).get());
    await assertFails(db('alice').ref(`messages/${AB}/m1`).get());
    await assertFails(db('alice').ref(`chats/${G1}`).get());
    await assertFails(db('alice').ref(`userEmails/${emailKeyOf('bob')}`).get());
  });

  it('should let Bob read the 1:1 history and chatMembers/G1 and reset his own counter', async () => {
    await assertSucceeds(db('bob').ref(`messages/${AB}`).orderByChild('createdAt').limitToLast(50).get());
    await assertSucceeds(db('bob').ref(`chatMembers/${G1}`).get());
    await assertSucceeds(db('bob').ref().update({ [`conversations/bob/${AB}/unreadCount`]: 0 }));
  });

  it('should deny Bob sending a 1:1 message to Alice (S-DEL-9)', async () => {
    await assertFails(
      db('bob').ref().update({
        [`messages/${AB}/m2`]: { senderUid: 'bob', type: 'text', text: 'oi', createdAt: NOW },
        [`conversations/bob/${AB}/lastMessageId`]: 'm2',
        [`conversations/alice/${AB}/lastMessageId`]: 'm2',
        [`conversations/alice/${AB}/unreadCount`]: INC,
      }),
    );
  });

  it('should deny Bob sending a request to Alice (S-DEL-9)', async () => {
    await assertFails(
      db('bob').ref().update({
        'contactRequests/alice/bob': { name: 'bob', email: emailOf('bob'), createdAt: NOW },
        'sentRequests/bob/alice': { email: emailOf('alice'), createdAt: NOW },
      }),
    );
  });

  it('should deny Bob adding Alice to G3 (S-DEL-9)', async () => {
    await assertFails(
      db('bob').ref().update({
        [`chatMembers/${G3}/alice`]: { role: 'member', joinedAt: NOW, name: 'alice' },
      }),
    );
  });

  it('should deny Bob blocking Alice (S-DEL-9)', async () => {
    await assertFails(
      db('bob').ref().update({
        'blocks/bob/alice': { name: 'alice', email: emailOf('alice'), createdAt: NOW },
      }),
    );
  });

  it('should let "Concluir exclusão" re-authenticate and write nothing (BR-DEL-005)', async () => {
    // New session of the marked uid (re-authenticated): the gate reads only the marker.
    const reauthenticated = env.authenticatedContext('alice', { email: emailOf('alice') }).database(DB_URL);
    await assertSucceeds(reauthenticated.ref('deletedUsers/alice').get());
    await assertFails(reauthenticated.ref('deletedUsers/alice').set({ deletedAt: NOW }));
    await assertFails(reauthenticated.ref('deletedUsers/alice').remove());
    // A second W30 (another device deleting at the same time) is denied: nothing more to write.
    await assertFails(reauthenticated.ref().update(w30()));
    assert.ok(await readRaw('deletedUsers/alice'));
    assert.equal(await readRaw('users/alice'), null);
  });

  it('should deny Alice writing anything again', async () => {
    await assertFails(db('alice').ref('users/alice').set({ name: 'alice', email: emailOf('alice'), createdAt: NOW }));
    await assertFails(db('alice').ref('publicProfiles/alice').set({ name: 'alice', updatedAt: NOW }));
    await assertFails(db('alice').ref(`userEmails/${emailKeyOf('alice')}`).set('alice'));
    await assertFails(db('alice').ref('presence/alice/connections/x').set(true));
    await assertFails(db('alice').ref(`typing/${AB}/alice`).set({ startedAt: NOW, updatedAt: NOW }));
    await assertFails(db('alice').ref(`chatReads/${AB}/alice`).set({ lastReadAt: NOW }));
    await assertFails(db('alice').ref(`chatMembers/${G2}/alice/name`).set('alice'));
  });

  describe('leftovers of a race, seeded after W30 (Q-DM-14 = A)', () => {
    beforeEach(async () => {
      await seed({
        'contacts/bob2/alice': entry('alice'),
        'sentRequests/carol2/alice': { email: emailOf('alice'), createdAt: 1 },
        'contactRequests/dave2/alice': entry('alice'),
      });
    });

    it('should let each owner remove the leftover', async () => {
      await assertSucceeds(db('bob2').ref('contacts/bob2/alice').remove());
      await assertSucceeds(db('carol2').ref('sentRequests/carol2/alice').remove());
      await assertSucceeds(db('dave2').ref('contactRequests/dave2/alice').remove());
    });

    it('should deny Eve removing any of the leftovers', async () => {
      await assertFails(db('eve').ref('contacts/bob2/alice').remove());
      await assertFails(db('eve').ref('sentRequests/carol2/alice').remove());
      await assertFails(db('eve').ref('contactRequests/dave2/alice').remove());
    });
  });

  it('should let a new account with the same e-mail write W1 and not read the old lists (BR-DEL-009)', async () => {
    const newDb = db('alice2', emailOf('alice'));
    await assertSucceeds(
      newDb.ref().update({
        'users/alice2': { name: 'Alice', email: emailOf('alice'), createdAt: NOW },
        'publicProfiles/alice2': { name: 'Alice', updatedAt: NOW },
        [`userEmails/${emailKeyOf('alice')}`]: 'alice2',
      }),
    );
    await assertFails(newDb.ref('contacts/alice').get());
    await assertFails(newDb.ref('conversations/alice').get());
  });
});

describe('a pair that is still current (no marker)', () => {
  it("should deny Bob2 removing only his side of a contact with Alice when Alice's side exists", async () => {
    await seed({
      ...account('bob2'),
      'contacts/bob2/alice': entry('alice'),
      'contacts/alice/bob2': entry('bob2'),
    });
    await assertFails(db('bob2').ref('contacts/bob2/alice').remove());
  });
});
