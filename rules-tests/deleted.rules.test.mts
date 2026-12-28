// STEP-DEL-01 (DM-14, BR-DEL-011, Q-DEL-2 = A): the deletedUsers marker is
// readable by signed-in users and every read is denied to the marked uid
// (rules-tests.md §11.1, rules-design §26). The marker is seeded with the rules
// disabled: the app cannot write it until STEP-DEL-02. Own emulator namespace,
// same database.rules.json (rules-design §17). Runs ONLY on the emulator:
//   npm run test:rules
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';

const NOW = { '.sv': 'timestamp' };

const NAMESPACE = 'demo-teams-deleted';
const EMULATOR_HOST =
  process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
const DAVE = { uid: 'dave', email: 'dave@example.com', name: 'Dave' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
const ERIN = { uid: 'erin', email: 'erin@example.com', name: 'Erin' };
const FRANK = { uid: 'frank', email: 'frank@example.com', name: 'Frank' };
const GINA = { uid: 'gina', email: 'gina@example.com', name: 'Gina' };
const HANK = { uid: 'hank', email: 'hank@example.com', name: 'Hank' };
type TestUser = typeof ALICE;

const ALICE_BOB = 'alice_bob';
const ALICE_ERIN = 'alice_erin';
const ALICE_FRANK = 'alice_frank';
const ALICE_GINA = 'alice_gina';
/** G1: Alice only admin, Bob (oldest) and Hank members. G2: Alice left. */
const G1 = 'G1aaaaaaaaaaaaaaaaaa';
const G2 = 'G2aaaaaaaaaaaaaaaaaa';
const ALICE_JOINED_G1 = 100;
const ALICE_LEFT_G2 = 300;
const THUMBNAIL = 'data:image/jpeg;base64,AAAA';

let env: RulesTestEnvironment;

const db = (user: TestUser) =>
  env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);
const anonDb = () => env.unauthenticatedContext().database(DB_URL);

async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().update(data);
  });
}

const markDeleted = (user: TestUser) =>
  seed({ [`deletedUsers/${user.uid}`]: { deletedAt: 1 } });

const profile = (user: TestUser) => ({
  name: user.name,
  email: user.email,
  createdAt: 1,
});
const entry = (user: TestUser) => ({
  name: user.name,
  email: user.email,
  createdAt: 1,
});
const summary = (extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: 'oi',
  lastMessageType: 'text',
  lastSenderUid: ALICE.uid,
  updatedAt: 10,
  unreadCount: 0,
  ...extra,
});
const imageMessage = (sender: TestUser, createdAt: number) => ({
  senderUid: sender.uid,
  type: 'image',
  image: { thumbnail: THUMBNAIL, width: 10, height: 10 },
  createdAt,
});

/** "Alice's world" of rules-tests §11. `aliceLeftG1` sets leftAt, as W30 will. */
async function seedAliceWorld({ aliceLeftG1 = false } = {}) {
  const everyone = [ALICE, BOB, CAROL, DAVE, ERIN, FRANK, HANK];
  await seed({
    ...Object.fromEntries(
      everyone.map(user => [`users/${user.uid}`, profile(user)]),
    ),
    ...Object.fromEntries(
      everyone.map(user => [
        `publicProfiles/${user.uid}`,
        { name: user.name, updatedAt: 1 },
      ]),
    ),
    [`userEmails/bob@example,com`]: BOB.uid,
    [`contacts/${ALICE.uid}/${BOB.uid}`]: entry(BOB),
    [`contacts/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
    [`sentRequests/${ALICE.uid}/${CAROL.uid}`]: entry(CAROL),
    [`contactRequests/${CAROL.uid}/${ALICE.uid}`]: entry(ALICE),
    [`contactRequests/${ALICE.uid}/${DAVE.uid}`]: entry(DAVE),
    [`sentRequests/${DAVE.uid}/${ALICE.uid}`]: entry(ALICE),
    [`blocks/${ERIN.uid}/${ALICE.uid}`]: entry(ALICE),
    [`blocks/${ALICE.uid}/${FRANK.uid}`]: entry(FRANK),
    [`messages/${ALICE_BOB}/m1`]: {
      senderUid: ALICE.uid,
      type: 'text',
      text: 'oi',
      createdAt: 10,
    },
    [`messages/${ALICE_BOB}/m2`]: imageMessage(ALICE, 11),
    [`attachments/${ALICE_BOB}/m2`]: { data: THUMBNAIL, width: 10, height: 10 },
    [`conversations/${ALICE.uid}/${ALICE_BOB}`]: summary({
      name: BOB.name,
      email: BOB.email,
    }),
    [`conversations/${BOB.uid}/${ALICE_BOB}`]: summary({
      name: ALICE.name,
      email: ALICE.email,
    }),
    [`conversations/${ALICE.uid}/${ALICE_ERIN}`]: summary({ name: ERIN.name }),
    [`conversations/${ALICE.uid}/${ALICE_FRANK}`]: summary({
      name: FRANK.name,
    }),
    [`conversations/${ALICE.uid}/${ALICE_GINA}`]: summary({ name: GINA.name }),
    [`chatReads/${ALICE_BOB}/${ALICE.uid}`]: { lastReadAt: 10 },
    [`chatReads/${ALICE_BOB}/${BOB.uid}`]: { lastReadAt: 10 },
    [`typing/${ALICE_BOB}/${BOB.uid}`]: { startedAt: 10, updatedAt: 10 },
    [`hiddenMessages/${ALICE.uid}/${ALICE_BOB}/m1`]: true,
    [`presence/${ALICE.uid}`]: { state: 'online', lastChanged: 10 },
    [`presence/${BOB.uid}`]: { state: 'online', lastChanged: 10 },
    [`privacySettings/${ALICE.uid}`]: {
      showPresence: true,
      showReadReceipts: true,
      updatedAt: 1,
    },
    [`chats/${G1}`]: { name: 'Projeto', createdAt: 1, createdBy: ALICE.uid },
    [`chatMembers/${G1}/${ALICE.uid}`]: {
      role: 'admin',
      joinedAt: ALICE_JOINED_G1,
      name: ALICE.name,
      ...(aliceLeftG1 ? { leftAt: 900 } : {}),
    },
    [`chatMembers/${G1}/${BOB.uid}`]: {
      role: 'member',
      joinedAt: 50,
      name: BOB.name,
    },
    [`chatMembers/${G1}/${HANK.uid}`]: {
      role: 'member',
      joinedAt: 60,
      name: HANK.name,
    },
    [`messages/${G1}/g1`]: {
      senderUid: ALICE.uid,
      type: 'text',
      text: 'oi grupo',
      createdAt: 200,
    },
    [`messages/${G1}/g2`]: imageMessage(ALICE, 210),
    [`attachments/${G1}/g2`]: { data: THUMBNAIL, width: 10, height: 10 },
    [`conversations/${ALICE.uid}/${G1}`]: summary({ name: 'Projeto' }),
    [`chats/${G2}`]: { name: 'Antigo', createdAt: 1, createdBy: BOB.uid },
    [`chatMembers/${G2}/${ALICE.uid}`]: {
      role: 'member',
      joinedAt: 100,
      leftAt: ALICE_LEFT_G2,
      name: ALICE.name,
    },
    [`chatMembers/${G2}/${BOB.uid}`]: {
      role: 'admin',
      joinedAt: 1,
      name: BOB.name,
    },
    [`messages/${G2}/x1`]: {
      senderUid: BOB.uid,
      type: 'text',
      text: 'antes',
      createdAt: 200,
    },
  });
}

/** Every read the app does as Alice, one per rule (19 `.read` rules, rules-design §26). */
const aliceReads: [string, () => Promise<unknown>][] = [
  ['users/alice', () => db(ALICE).ref(`users/${ALICE.uid}`).get()],
  [
    'publicProfiles/alice',
    () => db(ALICE).ref(`publicProfiles/${ALICE.uid}`).get(),
  ],
  [
    'publicProfiles/bob',
    () => db(ALICE).ref(`publicProfiles/${BOB.uid}`).get(),
  ],
  [
    'userEmails/bob@example,com',
    () => db(ALICE).ref('userEmails/bob@example,com').get(),
  ],
  [
    'contactRequests/alice',
    () => db(ALICE).ref(`contactRequests/${ALICE.uid}`).get(),
  ],
  [
    'sentRequests/alice',
    () => db(ALICE).ref(`sentRequests/${ALICE.uid}`).get(),
  ],
  ['contacts/alice', () => db(ALICE).ref(`contacts/${ALICE.uid}`).get()],
  ['blocks/alice', () => db(ALICE).ref(`blocks/${ALICE.uid}`).get()],
  [
    'conversations/alice',
    () => db(ALICE).ref(`conversations/${ALICE.uid}`).get(),
  ],
  ['chats/G1', () => db(ALICE).ref(`chats/${G1}`).get()],
  ['chatMembers/G1', () => db(ALICE).ref(`chatMembers/${G1}`).get()],
  [
    'chatMembers/G2/alice',
    () => db(ALICE).ref(`chatMembers/${G2}/${ALICE.uid}`).get(),
  ],
  [
    'messages/alice_bob (query)',
    () =>
      db(ALICE)
        .ref(`messages/${ALICE_BOB}`)
        .orderByChild('createdAt')
        .limitToLast(50)
        .get(),
  ],
  [
    'messages/G1 (startAt joinedAt)',
    () =>
      db(ALICE)
        .ref(`messages/${G1}`)
        .orderByChild('createdAt')
        .startAt(ALICE_JOINED_G1)
        .limitToLast(50)
        .get(),
  ],
  [
    'messages/G2 (endAt leftAt)',
    () =>
      db(ALICE)
        .ref(`messages/${G2}`)
        .orderByChild('createdAt')
        .startAt(100)
        .endAt(ALICE_LEFT_G2)
        .limitToLast(50)
        .get(),
  ],
  [
    'messages/alice_bob/m1',
    () => db(ALICE).ref(`messages/${ALICE_BOB}/m1`).get(),
  ],
  [
    'attachments/alice_bob/m2',
    () => db(ALICE).ref(`attachments/${ALICE_BOB}/m2`).get(),
  ],
  ['presence/alice', () => db(ALICE).ref(`presence/${ALICE.uid}`).get()],
  ['presence/bob', () => db(ALICE).ref(`presence/${BOB.uid}`).get()],
  ['typing/alice_bob', () => db(ALICE).ref(`typing/${ALICE_BOB}`).get()],
  [
    'chatReads/alice_bob/alice',
    () => db(ALICE).ref(`chatReads/${ALICE_BOB}/${ALICE.uid}`).get(),
  ],
  [
    'chatReads/alice_bob/bob',
    () => db(ALICE).ref(`chatReads/${ALICE_BOB}/${BOB.uid}`).get(),
  ],
  [
    'hiddenMessages/alice',
    () => db(ALICE).ref(`hiddenMessages/${ALICE.uid}`).get(),
  ],
  [
    'privacySettings/alice',
    () => db(ALICE).ref(`privacySettings/${ALICE.uid}`).get(),
  ],
];

/** Waits for the server to cancel (or not) a listener opened before `change`. */
async function isListenerCancelledAfter(
  reader: TestUser,
  path: string,
  change: () => Promise<void>,
) {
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
  const rules = readFileSync(
    new URL('../database.rules.json', import.meta.url),
    'utf8',
  );
  const response = await fetch(
    `http://${EMULATOR_HOST}/.settings/rules.json?ns=${NAMESPACE}`,
    {
      method: 'PUT',
      headers: { Authorization: 'Bearer owner' },
      body: rules,
    },
  );
  assert.equal(
    response.ok,
    true,
    `failed to load database.rules.json: ${await response.text()}`,
  );
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().set(null);
  });
});

describe('deletedUsers marker: reading (N-DEL-2)', () => {
  it('should let a signed-in alive user read a marker that exists and one that does not', async () => {
    await markDeleted(GINA);
    const existing = await assertSucceeds(
      db(BOB).ref(`deletedUsers/${GINA.uid}`).get(),
    );
    assert.equal(existing.exists(), true);
    const missing = await assertSucceeds(
      db(BOB).ref(`deletedUsers/${ALICE.uid}`).get(),
    );
    assert.equal(missing.exists(), false);
  });

  it('should deny an anonymous read of a marker and anyone reading the whole list', async () => {
    await markDeleted(GINA);
    await assertFails(anonDb().ref(`deletedUsers/${GINA.uid}`).get());
    await assertFails(anonDb().ref('deletedUsers').get());
    await assertFails(db(BOB).ref('deletedUsers').get());
    await assertFails(db(GINA).ref('deletedUsers').get());
  });

  it("should let the marked uid read its own marker but not another person's", async () => {
    await markDeleted(ALICE);
    await markDeleted(GINA);
    await assertSucceeds(db(ALICE).ref(`deletedUsers/${ALICE.uid}`).get());
    await assertFails(db(ALICE).ref(`deletedUsers/${GINA.uid}`).get());
    await assertFails(db(ALICE).ref(`deletedUsers/${BOB.uid}`).get());
  });

  // Since STEP-DEL-02 the owner writes it only together with the clean-up (W30).
  it('should deny anyone, the owner included, writing a marker without the clean-up, rewriting or deleting it', async () => {
    await seed({ [`users/${ALICE.uid}`]: profile(ALICE) });
    await markDeleted(GINA);
    await assertFails(
      db(ALICE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }),
    );
    await assertFails(
      db(BOB).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }),
    );
    await assertFails(
      db(GINA).ref(`deletedUsers/${GINA.uid}`).set({ deletedAt: NOW }),
    );
    await assertFails(db(GINA).ref(`deletedUsers/${GINA.uid}`).remove());
    await assertFails(db(BOB).ref(`deletedUsers/${GINA.uid}`).remove());
  });
});

describe('BR-DEL-011: the marked uid reads nothing, path by path', () => {
  for (const [label, read] of aliceReads) {
    it(`should deny the marked Alice reading ${label}`, async () => {
      await seedAliceWorld();
      await markDeleted(ALICE);
      await assertFails(read());
    });

    it(`should allow Alice reading ${label} without a marker (control)`, async () => {
      await seedAliceWorld();
      await assertSucceeds(read());
    });
  }

  it('should cancel a listener the marked uid opened before the marker appeared (V10)', async () => {
    await seedAliceWorld();
    const cancelled = await isListenerCancelledAfter(
      ALICE,
      `conversations/${ALICE.uid}`,
      () => markDeleted(ALICE),
    );
    assert.equal(cancelled, true);
  });

  it('should keep the listener of another user open when Alice gets the marker', async () => {
    await seedAliceWorld();
    const cancelled = await isListenerCancelledAfter(
      BOB,
      `conversations/${BOB.uid}`,
      () => markDeleted(ALICE),
    );
    assert.equal(cancelled, false);
  });
});

describe('participants keep reading after the marker (BR-DEL-004)', () => {
  it("should let Bob read the 1:1 history, a message by id and Alice's image attachment", async () => {
    await seedAliceWorld();
    await markDeleted(ALICE);
    const page = await assertSucceeds(
      db(BOB)
        .ref(`messages/${ALICE_BOB}`)
        .orderByChild('createdAt')
        .limitToLast(50)
        .get(),
    );
    assert.equal(page.numChildren(), 2);
    await assertSucceeds(db(BOB).ref(`messages/${ALICE_BOB}/m1`).get());
    await assertSucceeds(db(BOB).ref(`attachments/${ALICE_BOB}/m2`).get());
    await assertSucceeds(db(BOB).ref(`deletedUsers/${ALICE.uid}`).get());
  });

  it("should let Bob and Hank read chatMembers/G1 with Alice's entry, the messages and her attachment", async () => {
    await seedAliceWorld({ aliceLeftG1: true });
    await markDeleted(ALICE);
    for (const member of [BOB, HANK]) {
      const members = await assertSucceeds(
        db(member).ref(`chatMembers/${G1}`).get(),
      );
      assert.equal(members.child(ALICE.uid).child('leftAt').exists(), true);
      const joinedAt = member === BOB ? 50 : 60;
      await assertSucceeds(
        db(member)
          .ref(`messages/${G1}`)
          .orderByChild('createdAt')
          .startAt(joinedAt)
          .limitToLast(50)
          .get(),
      );
      await assertSucceeds(db(member).ref(`attachments/${G1}/g2`).get());
    }
  });
});

describe('lazy clean-up by the list owner (BR-DEL-007, Q-DM-14 = A)', () => {
  it('should let Erin remove her block of the deleted Alice and deny Eve doing it', async () => {
    await seedAliceWorld();
    await markDeleted(ALICE);
    await assertFails(db(EVE).ref(`blocks/${ERIN.uid}/${ALICE.uid}`).remove());
    await assertSucceeds(
      db(ERIN).ref(`blocks/${ERIN.uid}/${ALICE.uid}`).remove(),
    );
  });

  it('should let Bob remove leftover contact and request entries whose other side is gone', async () => {
    await markDeleted(ALICE);
    await seed({
      [`users/${BOB.uid}`]: profile(BOB),
      [`contacts/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
      [`sentRequests/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
    });
    await assertSucceeds(
      db(BOB).ref(`contacts/${BOB.uid}/${ALICE.uid}`).remove(),
    );
    await assertSucceeds(
      db(BOB).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
    await assertSucceeds(
      db(BOB).ref(`sentRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
  });

  it("should deny Eve removing Bob's leftover entries of the deleted Alice", async () => {
    await markDeleted(ALICE);
    await seed({
      [`contacts/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
      [`sentRequests/${BOB.uid}/${ALICE.uid}`]: entry(ALICE),
    });
    await assertFails(db(EVE).ref(`contacts/${BOB.uid}/${ALICE.uid}`).remove());
    await assertFails(
      db(EVE).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
    await assertFails(
      db(EVE).ref(`sentRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
  });
});
