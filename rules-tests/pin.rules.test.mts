// STEP-PIN-01 (DM-16, W51): `pinnedAt` no meu resumo da conversa, só do dono,
// horário do servidor ou removido, novo só sem `archivedAt`; o W18 novo
// desafixa; as escritas de hoje não o mudam (rules-tests.md §14.2,
// rules-design §42). Namespace próprio do emulador (demo-teams-pin). O W30
// com `pinnedAt` semeado fica em account-deletion.rules.test.mts. Rodam
// SOMENTE no Firebase Emulator:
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

// src/lib usa imports sem extensão (o Metro resolve); o Node precisa de `.ts`.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const isExtensionless =
      specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier);
    return nextResolve(isExtensionless ? `${specifier}.ts` : specifier, context);
  },
});
const { buildClearConversationUpdate } = await import(
  '../src/lib/clear-conversation.ts'
);

const NOW = { '.sv': 'timestamp' };
const INC = { '.sv': { increment: 1 } };
const PINNED_AT = 7;

const NAMESPACE = 'demo-teams-pin';
const EMULATOR_HOST =
  process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

type TestUser = { uid: string; email: string; name: string };
const person = (uid: string, name: string): TestUser => ({
  uid,
  email: `${uid}@example.com`,
  name,
});

const ALICE = person('alice', 'Alice');
const BOB = person('bob', 'Bob');
const CAROL = person('carol', 'Carol');
const DAVE = person('dave', 'Dave');
const EVE = person('eve', 'Eve');
const FRANK = person('frank', 'Frank');
const EVERYONE = [ALICE, BOB, CAROL, DAVE, EVE, FRANK];

/** 1:1: Alice e Bob contatos; Carol ex-contato (somente leitura); Frank bloqueado por Alice. */
const AB = 'alice_bob';
const AC = 'alice_carol';
const AF = 'alice_frank';
/** G: Alice admin; Bob, Carol e Frank ativos; Dave saiu. */
const G = '-Nabc-defGHIJ0123456';
const GROUP_NAME = 'Projeto';

let env: RulesTestEnvironment;

const db = (user: TestUser) =>
  env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);
const anonDb = () => env.unauthenticatedContext().database(DB_URL);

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

const emailKey = (email: string) => email.toLowerCase().replace(/\./g, ',');
const contactPair = (first: TestUser, second: TestUser) => ({
  [`contacts/${first.uid}/${second.uid}`]: {
    name: second.name,
    email: second.email,
    createdAt: 1,
  },
  [`contacts/${second.uid}/${first.uid}`]: {
    name: first.name,
    email: first.email,
    createdAt: 1,
  },
});
const directSummary = (peer: TestUser, lastSender: TestUser, createdAt: number) => ({
  lastMessageId: 'm1',
  lastMessage: 'oi',
  lastMessageType: 'text',
  lastSenderUid: lastSender.uid,
  updatedAt: createdAt,
  unreadCount: 0,
  name: peer.name,
  email: peer.email,
});
const groupSummary = {
  lastMessageId: 'm1',
  lastMessage: '',
  lastMessageType: 'system',
  lastSenderUid: ALICE.uid,
  updatedAt: 100,
  unreadCount: 0,
  name: GROUP_NAME,
};

/** Hora da última mensagem 1:1 (de Bob): recente, dentro dos prazos de editar e apagar. */
let lastMessageAt = 0;

async function seedWorld() {
  lastMessageAt = Date.now() - 60 * 1000;
  const data: Record<string, unknown> = {
    ...contactPair(ALICE, BOB),
    ...contactPair(ALICE, DAVE),
    [`blocks/${ALICE.uid}/${FRANK.uid}`]: {
      name: FRANK.name,
      email: FRANK.email,
      createdAt: 1,
    },
    [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
    [`messages/${G}/m1`]: {
      senderUid: ALICE.uid,
      type: 'system',
      event: 'groupCreated',
      createdAt: 100,
    },
    [`chatMembers/${G}/alice`]: { role: 'admin', joinedAt: 100 },
    [`chatMembers/${G}/bob`]: { role: 'member', joinedAt: 100 },
    [`chatMembers/${G}/carol`]: { role: 'member', joinedAt: 100 },
    [`chatMembers/${G}/frank`]: { role: 'member', joinedAt: 100 },
    [`chatMembers/${G}/dave`]: { role: 'member', joinedAt: 100, leftAt: 150 },
  };
  for (const user of EVERYONE) {
    data[`users/${user.uid}`] = { name: user.name, email: user.email, createdAt: 1 };
    data[`userEmails/${emailKey(user.email)}`] = user.uid;
    data[`publicProfiles/${user.uid}`] = { name: user.name, updatedAt: 1 };
  }
  for (const user of [ALICE, BOB, CAROL, FRANK, DAVE]) {
    data[`conversations/${user.uid}/${G}`] = groupSummary;
  }
  for (const [chat, peer] of [
    [AB, BOB],
    [AC, CAROL],
    [AF, FRANK],
  ] as const) {
    data[`messages/${chat}/m1`] = {
      senderUid: peer.uid,
      type: 'text',
      text: 'oi',
      createdAt: lastMessageAt,
    };
    data[`conversations/alice/${chat}`] = directSummary(peer, peer, lastMessageAt);
    data[`conversations/${peer.uid}/${chat}`] = directSummary(ALICE, peer, lastMessageAt);
  }
  await seed(data);
}

/** `pinnedAt` já gravado nos resumos dados (o estado depois do W51). */
const seedPinned = (...summaries: string[]) =>
  seed(Object.fromEntries(summaries.map(path => [`${path}/pinnedAt`, PINNED_AT])));

const pinnedAtOf = (summary: string) => readRaw(`${summary}/pinnedAt`);

/** W11 de `sender` para `other` no 1:1, como o app grava (write-sets W11). */
function w11(sender: TestUser, other: TestUser, messageId: string) {
  const chat = sender.uid < other.uid ? `${sender.uid}_${other.uid}` : `${other.uid}_${sender.uid}`;
  const preview = (owner: TestUser) => ({
    [`conversations/${owner.uid}/${chat}/lastMessageId`]: messageId,
    [`conversations/${owner.uid}/${chat}/lastMessage`]: 'Oi!',
    [`conversations/${owner.uid}/${chat}/lastMessageType`]: 'text',
    [`conversations/${owner.uid}/${chat}/lastSenderUid`]: sender.uid,
    [`conversations/${owner.uid}/${chat}/updatedAt`]: NOW,
  });
  return {
    [`messages/${chat}/${messageId}`]: {
      senderUid: sender.uid,
      type: 'text',
      text: 'Oi!',
      createdAt: NOW,
    },
    ...preview(sender),
    ...preview(other),
    [`conversations/${other.uid}/${chat}/unreadCount`]: INC,
    [`conversations/${other.uid}/${chat}/name`]: sender.name,
    [`conversations/${other.uid}/${chat}/email`]: sender.email,
    [`conversations/${sender.uid}/${chat}/name`]: other.name,
    [`conversations/${sender.uid}/${chat}/email`]: other.email,
    [`conversations/${sender.uid}/${chat}/unreadCount`]: 0,
  };
}

/** W12 de `sender` no grupo G para os outros ativos. */
function w12(sender: TestUser, recipients: readonly TestUser[], messageId: string) {
  const changes: Record<string, unknown> = {
    [`messages/${G}/${messageId}`]: {
      type: 'text',
      senderUid: sender.uid,
      text: 'Oi',
      createdAt: NOW,
    },
  };
  const preview = (owner: TestUser) => {
    const summary = `conversations/${owner.uid}/${G}`;
    changes[`${summary}/lastMessageId`] = messageId;
    changes[`${summary}/lastMessage`] = 'Oi';
    changes[`${summary}/lastMessageType`] = 'text';
    changes[`${summary}/lastSenderUid`] = sender.uid;
    changes[`${summary}/updatedAt`] = NOW;
  };
  preview(sender);
  changes[`conversations/${sender.uid}/${G}/unreadCount`] = 0;
  for (const recipient of recipients) {
    preview(recipient);
    changes[`conversations/${recipient.uid}/${G}/unreadCount`] = INC;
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
  await seedWorld();
});

const ALICE_AB = `conversations/alice/${AB}`;

describe('W51: fixar e desafixar (FR-PIN-001, BR-PIN-002)', () => {
  it('should let Alice pin with the server time and unpin', async () => {
    for (const chat of [AB, G]) {
      const pinnedAt = db(ALICE).ref(`conversations/alice/${chat}/pinnedAt`);
      await assertSucceeds(pinnedAt.set(NOW));
      assert.equal(typeof (await pinnedAtOf(`conversations/alice/${chat}`)), 'number');
      await assertSucceeds(pinnedAt.remove());
      assert.equal(await pinnedAtOf(`conversations/alice/${chat}`), null);
    }
  });

  it('should let Alice pin a read-only 1:1, a 1:1 with a block and Dave a group he left', async () => {
    await assertSucceeds(db(ALICE).ref(`conversations/alice/${AC}/pinnedAt`).set(NOW));
    await assertSucceeds(db(ALICE).ref(`conversations/alice/${AF}/pinnedAt`).set(NOW));
    await assertSucceeds(db(DAVE).ref(`conversations/dave/${G}/pinnedAt`).set(NOW));
  });

  it('should deny a client pinnedAt or a text', async () => {
    const pinnedAt = db(ALICE).ref(`${ALICE_AB}/pinnedAt`);
    for (const value of [1, Date.now() + 60 * 60 * 1000, 'agora']) {
      await assertFails(pinnedAt.set(value));
    }
  });

  it("should deny Bob writing or removing Alice's pinnedAt, Eve and an account with the marker", async () => {
    await assertFails(db(BOB).ref(`${ALICE_AB}/pinnedAt`).set(NOW));
    await assertFails(db(BOB).ref().update({ ...w11(BOB, ALICE, 'm2'), [`${ALICE_AB}/pinnedAt`]: NOW }));
    await seedPinned(ALICE_AB);
    await assertFails(db(BOB).ref(`${ALICE_AB}/pinnedAt`).remove());
    await assertFails(db(EVE).ref(`${ALICE_AB}/pinnedAt`).remove());
    await assertFails(anonDb().ref(`${ALICE_AB}/pinnedAt`).set(NOW));
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(db(ALICE).ref(`conversations/alice/${G}/pinnedAt`).set(NOW));
    assert.equal(await pinnedAtOf(ALICE_AB), PINNED_AT);
  });

  it('should deny pinning an archived conversation (Q-PIN-2 = A)', async () => {
    await seed({ [`${ALICE_AB}/archivedAt`]: 5 });
    await assertFails(db(ALICE).ref(`${ALICE_AB}/pinnedAt`).set(NOW));
  });

  it('should deny pinning and archiving in the same update', async () => {
    await assertFails(
      db(ALICE).ref(ALICE_AB).update({ archivedAt: NOW, pinnedAt: NOW }),
    );
  });

  it('should accept a fourth pinned conversation: the limit is only in the app (D-P6-3)', async () => {
    await seedPinned(ALICE_AB, `conversations/alice/${AC}`, `conversations/alice/${AF}`);
    await assertSucceeds(db(ALICE).ref(`conversations/alice/${G}/pinnedAt`).set(NOW));
  });
});

describe('W18, W19 and the writes of the others (BR-PIN-006)', () => {
  it('should accept the new W18: archive and unpin in one write', async () => {
    await seedPinned(ALICE_AB);
    await assertSucceeds(db(ALICE).ref(ALICE_AB).update({ archivedAt: NOW, pinnedAt: null }));
    assert.equal(await pinnedAtOf(ALICE_AB), null);
    assert.equal(typeof (await readRaw(`${ALICE_AB}/archivedAt`)), 'number');
  });

  it('should still accept the old W18 (only archivedAt) on a pinned conversation', async () => {
    await seedPinned(ALICE_AB);
    await assertSucceeds(db(ALICE).ref(`${ALICE_AB}/archivedAt`).set(NOW));
    assert.equal(await pinnedAtOf(ALICE_AB), PINNED_AT);
  });

  it('should let the owner unarchive removing archivedAt and pinnedAt in one update (old-app archive)', async () => {
    await seed({ [`${ALICE_AB}/archivedAt`]: 5, [`${ALICE_AB}/pinnedAt`]: PINNED_AT });
    await assertSucceeds(db(ALICE).ref(ALICE_AB).update({ archivedAt: null, pinnedAt: null }));
    assert.equal(await readRaw(`${ALICE_AB}/archivedAt`), null);
    assert.equal(await pinnedAtOf(ALICE_AB), null);
  });

  it("should deny Bob removing Alice's archivedAt and pinnedAt", async () => {
    await seed({ [`${ALICE_AB}/archivedAt`]: 5, [`${ALICE_AB}/pinnedAt`]: PINNED_AT });
    await assertFails(db(BOB).ref(ALICE_AB).update({ archivedAt: null, pinnedAt: null }));
  });

  it('should accept W19 of an archived conversation removing pinnedAt too', async () => {
    await seed({ [`${ALICE_AB}/archivedAt`]: 5, [`${ALICE_AB}/pinnedAt`]: PINNED_AT });
    await assertSucceeds(
      db(ALICE).ref().update(buildClearConversationUpdate(ALICE.uid, AB, NOW, true)),
    );
    assert.equal(await pinnedAtOf(ALICE_AB), null);
  });

  it('should keep pinnedAt when Alice clears the conversation (W19, Q-PIN-4 = A)', async () => {
    await seedPinned(ALICE_AB);
    await assertSucceeds(
      db(ALICE).ref().update(buildClearConversationUpdate(ALICE.uid, AB, NOW)),
    );
    assert.equal(await pinnedAtOf(ALICE_AB), PINNED_AT);
  });

  it("should keep Alice's pinnedAt on Bob's W11 and W12", async () => {
    await seedPinned(ALICE_AB, `conversations/alice/${G}`);
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2')));
    await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL, FRANK], 'm3')));
    assert.equal(await pinnedAtOf(ALICE_AB), PINNED_AT);
    assert.equal(await pinnedAtOf(`conversations/alice/${G}`), PINNED_AT);
  });
});
