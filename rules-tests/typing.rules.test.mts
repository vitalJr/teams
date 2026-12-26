// Testes das regras de `typing` (STEP-PRS-02, W27; rules-design §19, rules-tests §10.1).
// Namespace próprio do emulador (rules-design §17), carregando o mesmo
// database.rules.json; roda em paralelo com os outros arquivos.
// Rodam SOMENTE no Firebase Emulator (projeto "demo-teams"):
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
const INC = { '.sv': { increment: 1 } };

const NAMESPACE = 'demo-teams-typing';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
type TestUser = typeof ALICE;

const chatId = (first: string, second: string) =>
  first < second ? `${first}_${second}` : `${second}_${first}`;
const DIRECT = chatId(ALICE.uid, BOB.uid);
/** `push().key` com `_` → `-` (newGroupId). */
const G = 'G0123456789abcdefghi';
const PREFIX = 'data:image/jpeg;base64,';
const THUMB = PREFIX + 'A'.repeat(200);
const FULL = PREFIX + 'A'.repeat(2000);

let env: RulesTestEnvironment;

const db = (user: TestUser) =>
  env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);
const anonDb = () => env.unauthenticatedContext().database(DB_URL);
const typingOf = (chat: string, user: TestUser) => `typing/${chat}/${user.uid}`;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().update(data);
  });
}

async function read(path: string): Promise<unknown> {
  let value: unknown;
  await env.withSecurityRulesDisabled(async context => {
    value = (await context.database(DB_URL).ref(path).get()).val();
  });
  return value;
}

const profile = (user: TestUser) => ({ name: user.name, email: user.email, createdAt: 1 });

const contactPair = (first: TestUser, second: TestUser) => ({
  [`contacts/${first.uid}/${second.uid}`]: { name: second.name, email: second.email, createdAt: 1 },
  [`contacts/${second.uid}/${first.uid}`]: { name: first.name, email: first.email, createdAt: 1 },
});

/** Perfis de todos e Alice–Bob contatos nos dois lados. */
async function seedPeople() {
  const users: Record<string, unknown> = {};
  for (const user of [ALICE, BOB, CAROL, EVE]) {
    users[`users/${user.uid}`] = profile(user);
  }
  await seed({ ...users, ...contactPair(ALICE, BOB) });
}

/** Grupo de Alice (admin), Bob e Carol; `leftAt` por membro quando pedido. */
async function seedGroup(leftAt: Partial<Record<string, number>> = {}) {
  await seedPeople();
  const data: Record<string, unknown> = {
    [`chats/${G}`]: { name: 'Projeto', createdAt: 100, createdBy: ALICE.uid },
  };
  for (const user of [ALICE, BOB, CAROL]) {
    const left = leftAt[user.uid];
    data[`chatMembers/${G}/${user.uid}`] = {
      role: user === ALICE ? 'admin' : 'member',
      joinedAt: 100,
      ...(left === undefined ? {} : { leftAt: left }),
    };
    data[`conversations/${user.uid}/${G}`] = {
      lastMessageId: 'm1',
      lastMessage: '',
      lastMessageType: 'system',
      lastSenderUid: ALICE.uid,
      updatedAt: 100,
      unreadCount: 0,
      name: 'Projeto',
    };
  }
  data[`messages/${G}/m1`] = { senderUid: ALICE.uid, type: 'system', event: 'groupCreated', createdAt: 100 };
  await seed(data);
}

/** W27, começar: `onDisconnect().remove()` antes do `set`. */
async function startTyping(user: TestUser, chat: string, database = db(user)) {
  const typingRef = database.ref(typingOf(chat, user));
  await typingRef.onDisconnect().remove();
  await typingRef.set({ startedAt: NOW, updatedAt: NOW });
}

/** W11 exatamente como o app grava (resumos dos dois lados) + `typing/c/me = null`. */
function w11(sender: TestUser, other: TestUser, typingUid = sender.uid): Record<string, unknown> {
  const chat = chatId(sender.uid, other.uid);
  const preview = (owner: TestUser) => ({
    [`conversations/${owner.uid}/${chat}/lastMessageId`]: 'm1',
    [`conversations/${owner.uid}/${chat}/lastMessage`]: 'Oi!',
    [`conversations/${owner.uid}/${chat}/lastMessageType`]: 'text',
    [`conversations/${owner.uid}/${chat}/lastSenderUid`]: sender.uid,
    [`conversations/${owner.uid}/${chat}/updatedAt`]: NOW,
  });
  return {
    [`messages/${chat}/m1`]: { senderUid: sender.uid, type: 'text', text: 'Oi!', createdAt: NOW },
    ...preview(sender),
    [`conversations/${sender.uid}/${chat}/unreadCount`]: 0,
    ...preview(other),
    [`conversations/${other.uid}/${chat}/unreadCount`]: INC,
    [`conversations/${other.uid}/${chat}/name`]: sender.name,
    [`conversations/${other.uid}/${chat}/email`]: sender.email,
    [`typing/${chat}/${typingUid}`]: null,
  };
}

/** W13 1:1: o mapa do W11 com imagem e anexo. */
function w13(sender: TestUser, other: TestUser): Record<string, unknown> {
  const chat = chatId(sender.uid, other.uid);
  const changes = w11(sender, other);
  changes[`messages/${chat}/m1`] = {
    senderUid: sender.uid,
    type: 'image',
    image: { thumbnail: THUMB, width: 640, height: 480 },
    createdAt: NOW,
  };
  changes[`attachments/${chat}/m1`] = FULL;
  changes[`conversations/${sender.uid}/${chat}/lastMessage`] = '';
  changes[`conversations/${sender.uid}/${chat}/lastMessageType`] = 'image';
  changes[`conversations/${other.uid}/${chat}/lastMessage`] = '';
  changes[`conversations/${other.uid}/${chat}/lastMessageType`] = 'image';
  return changes;
}

/** W12 (ou W13 em grupo com `image`) para os ativos `others`, com `typing/G/me = null`. */
function w12(sender: TestUser, others: readonly TestUser[], image = false): Record<string, unknown> {
  const type = image ? 'image' : 'text';
  const changes: Record<string, unknown> = {
    [`messages/${G}/m9`]: image
      ? { senderUid: sender.uid, type, image: { thumbnail: THUMB, width: 640, height: 480 }, createdAt: NOW }
      : { senderUid: sender.uid, type, text: 'Oi, grupo', createdAt: NOW },
    [`typing/${G}/${sender.uid}`]: null,
  };
  if (image) {
    changes[`attachments/${G}/m9`] = FULL;
  }
  for (const owner of [sender, ...others]) {
    const summary = `conversations/${owner.uid}/${G}`;
    changes[`${summary}/lastMessageId`] = 'm9';
    changes[`${summary}/lastMessage`] = image ? '' : 'Oi, grupo';
    changes[`${summary}/lastMessageType`] = type;
    changes[`${summary}/lastSenderUid`] = sender.uid;
    changes[`${summary}/updatedAt`] = NOW;
    changes[`${summary}/unreadCount`] = owner === sender ? 0 : INC;
  }
  return changes;
}

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-teams' });
  const rules = readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8');
  const response = await fetch(`http://${EMULATOR_HOST}/.settings/rules.json?ns=${NAMESPACE}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: rules,
  });
  assert.equal(response.ok, true, `falha ao carregar database.rules.json: ${await response.text()}`);
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().set(null);
  });
});

describe('typing 1:1: gravar (W27)', () => {
  it('should let Alice start, renew only updatedAt and remove her entry', async () => {
    await seedPeople();
    await assertSucceeds(startTyping(ALICE, DIRECT));
    const started = (await read(typingOf(DIRECT, ALICE))) as { startedAt: number; updatedAt: number };
    assert.equal(typeof started.startedAt, 'number');
    await sleep(20);
    await assertSucceeds(db(ALICE).ref(typingOf(DIRECT, ALICE)).update({ updatedAt: NOW }));
    const renewed = (await read(typingOf(DIRECT, ALICE))) as { startedAt: number; updatedAt: number };
    assert.equal(renewed.startedAt, started.startedAt);
    assert.ok(renewed.updatedAt >= started.updatedAt);
    await assertSucceeds(db(ALICE).ref(typingOf(DIRECT, ALICE)).remove());
    assert.equal(await read(typingOf(DIRECT, ALICE)), null);
  });

  it('should remove the entry when the connection drops (onDisconnect)', async () => {
    await seedPeople();
    const alice = db(ALICE);
    await startTyping(ALICE, DIRECT, alice);
    alice.goOffline();
    const start = Date.now();
    let value = await read(typingOf(DIRECT, ALICE));
    while (value !== null && Date.now() - start < 3000) {
      await sleep(50);
      value = await read(typingOf(DIRECT, ALICE));
    }
    assert.equal(value, null);
  });

  it('should reject updatedAt or startedAt from the client clock', async () => {
    await seedPeople();
    const typingRef = db(ALICE).ref(typingOf(DIRECT, ALICE));
    await assertFails(typingRef.set({ startedAt: NOW, updatedAt: Date.now() - 1000 }));
    await assertFails(typingRef.set({ startedAt: Date.now() - 1000, updatedAt: NOW }));
  });

  it('should reject changing startedAt to a value other than the server time', async () => {
    await seedPeople();
    await startTyping(ALICE, DIRECT);
    await assertFails(db(ALICE).ref(typingOf(DIRECT, ALICE)).update({ startedAt: 5, updatedAt: NOW }));
  });

  it('should reject an entry without startedAt or with an extra field', async () => {
    await seedPeople();
    const typingRef = db(ALICE).ref(typingOf(DIRECT, ALICE));
    await assertFails(typingRef.set({ updatedAt: NOW }));
    await assertFails(typingRef.set({ startedAt: NOW, updatedAt: NOW, text: 'oi' }));
  });

  it("should reject Alice writing Bob's entry", async () => {
    await seedPeople();
    await assertFails(db(ALICE).ref(typingOf(DIRECT, BOB)).set({ startedAt: NOW, updatedAt: NOW }));
  });

  it('should reject writing after the contact was removed (W8)', async () => {
    await seedPeople();
    await seed({ [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
    await assertFails(startTyping(ALICE, DIRECT));
  });

  it('should reject writing with a block in either direction', async () => {
    await seedPeople();
    await seed({ [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
    await assertFails(startTyping(ALICE, DIRECT));
    await seed({
      [`blocks/${BOB.uid}/${ALICE.uid}`]: null,
      [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    });
    await assertFails(startTyping(ALICE, DIRECT));
  });

  it('should reject writing from an account with the deletion marker', async () => {
    await seedPeople();
    await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
    await assertFails(startTyping(ALICE, DIRECT));
  });

  it('should reject a non-canonical chat id and Eve', async () => {
    await seedPeople();
    await assertFails(startTyping(ALICE, `${BOB.uid}_${ALICE.uid}`));
    await assertFails(startTyping(EVE, chatId(EVE.uid, ALICE.uid)));
    await assertFails(startTyping(EVE, DIRECT));
  });
});

describe('typing 1:1: ler', () => {
  it('should let Bob read typing of the chat', async () => {
    await seedPeople();
    await startTyping(ALICE, DIRECT);
    await assertSucceeds(db(BOB).ref(`typing/${DIRECT}`).get());
  });

  it('should deny Eve, anonymous and the typing root', async () => {
    await seedPeople();
    await assertFails(db(EVE).ref(`typing/${DIRECT}`).get());
    await assertFails(anonDb().ref(`typing/${DIRECT}`).get());
    await assertFails(db(ALICE).ref('typing').get());
  });
});

describe('typing em grupo', () => {
  it('should let an active member write', async () => {
    await seedGroup();
    await assertSucceeds(startTyping(BOB, G));
  });

  it('should deny writing for who left, but let them remove their own entry', async () => {
    await seedGroup({ carol: 250 });
    await assertFails(startTyping(CAROL, G));
    await seed({ [typingOf(G, CAROL)]: { startedAt: 1, updatedAt: 1 } });
    await assertSucceeds(db(CAROL).ref(typingOf(G, CAROL)).remove());
  });

  it("should deny Alice writing Bob's entry in the group", async () => {
    await seedGroup();
    await assertFails(db(ALICE).ref(typingOf(G, BOB)).set({ startedAt: NOW, updatedAt: NOW }));
    await seed({ [typingOf(G, BOB)]: { startedAt: 1, updatedAt: 1 } });
    await assertFails(db(ALICE).ref(typingOf(G, BOB)).remove());
  });

  it('should deny Eve writing in the group', async () => {
    await seedGroup();
    await assertFails(startTyping(EVE, G));
  });

  it('should let active members read, also who blocked the typer (S-PRS-4)', async () => {
    await seedGroup();
    await seed({ [`blocks/${CAROL.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
    await startTyping(BOB, G);
    await assertSucceeds(db(ALICE).ref(`typing/${G}`).get());
    await assertSucceeds(db(CAROL).ref(`typing/${G}`).get());
  });

  it('should deny reading for who left and Eve', async () => {
    await seedGroup({ carol: 250 });
    await assertFails(db(CAROL).ref(`typing/${G}`).get());
    await assertFails(db(EVE).ref(`typing/${G}`).get());
  });
});

describe('envio com typing/c/me = null (W11, W12, W13)', () => {
  it('should accept W11 with the own typing entry removed', async () => {
    await seedPeople();
    await startTyping(ALICE, DIRECT);
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB)));
    assert.equal(await read(typingOf(DIRECT, ALICE)), null);
  });

  it('should accept W13 (1:1 image) with the own typing entry removed', async () => {
    await seedPeople();
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB)));
  });

  it('should accept W12 and W13 in a group with the own typing entry removed', async () => {
    await seedGroup();
    await startTyping(BOB, G);
    await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL])));
    assert.equal(await read(typingOf(G, BOB)), null);
    await seed({ [`messages/${G}/m9`]: null, [`attachments/${G}/m9`]: null });
    await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL], true)));
  });

  it("should reject W11 that removes the other person's entry", async () => {
    await seedPeople();
    await seed({ [typingOf(DIRECT, BOB)]: { startedAt: 1, updatedAt: 1 } });
    await assertFails(db(ALICE).ref().update(w11(ALICE, BOB, BOB.uid)));
  });
});
