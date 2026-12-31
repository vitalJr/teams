// STEP-MUT-01 (DM-16, W50): `mutedAt` no meu resumo da conversa, só do dono,
// horário do servidor ou removido; as escritas de hoje não o apagam nem o
// mudam (rules-tests.md §14.1, rules-design §41). Namespace próprio do
// emulador (demo-teams-mute), com o mesmo database.rules.json. O W30 com
// `mutedAt` semeado fica em account-deletion.rules.test.mts (mesmo mundo do
// W30 inteiro). Rodam SOMENTE no Firebase Emulator:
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
import {
  buildAddMembersUpdate,
  buildRemoveMemberUpdate,
  buildRenameGroupUpdate,
} from '../src/modules/groups/group.writes.ts';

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
const { buildDeleteForAllUpdate } = await import('../src/lib/message-delete.ts');

const NOW = { '.sv': 'timestamp' };
const INC = { '.sv': { increment: 1 } };
const MUTED_AT = 7;

const NAMESPACE = 'demo-teams-mute';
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

/** `mutedAt` já gravado nos resumos dados (o estado depois do W50). */
const seedMuted = (...summaries: string[]) =>
  seed(Object.fromEntries(summaries.map(path => [`${path}/mutedAt`, MUTED_AT])));

const mutedAtOf = (summary: string) => readRaw(`${summary}/mutedAt`);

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

/** W13 1:1 de Bob para Alice: o W11 com `type: 'image'`, `image` e o anexo. */
function w13(messageId: string) {
  const prefix = 'data:image/jpeg;base64,';
  const jpeg = (length: number) => prefix + 'A'.repeat(length - prefix.length);
  const changes: Record<string, unknown> = w11(BOB, ALICE, messageId);
  for (const owner of [ALICE, BOB]) {
    changes[`conversations/${owner.uid}/${AB}/lastMessage`] = '';
    changes[`conversations/${owner.uid}/${AB}/lastMessageType`] = 'image';
  }
  changes[`messages/${AB}/${messageId}`] = {
    senderUid: BOB.uid,
    type: 'image',
    image: { thumbnail: jpeg(200), width: 1024, height: 768 },
    createdAt: NOW,
  };
  changes[`attachments/${AB}/${messageId}`] = jpeg(2000);
  return changes;
}

/** W14 (o mesmo mapa do `buildEditMessageUpdate`): Bob edita a última do 1:1. */
const w14 = () => ({
  [`messages/${AB}/m1/text`]: 'oi editado',
  [`messages/${AB}/m1/editedAt`]: NOW,
  [`conversations/alice/${AB}/lastMessage`]: 'oi editado',
  [`conversations/bob/${AB}/lastMessage`]: 'oi editado',
});

const activeExcept = (...excluded: TestUser[]) =>
  [ALICE, BOB, CAROL, FRANK]
    .filter(user => !excluded.includes(user))
    .map(user => user.uid);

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

describe('W50: silenciar e reativar (FR-MUT-001, BR-MUT-002)', () => {
  it('should let Alice mute and reactivate the 1:1 and the group with the server time', async () => {
    for (const chat of [AB, G]) {
      const mutedAt = db(ALICE).ref(`conversations/alice/${chat}/mutedAt`);
      await assertSucceeds(mutedAt.set(NOW));
      assert.equal(typeof (await mutedAtOf(`conversations/alice/${chat}`)), 'number');
      await assertSucceeds(mutedAt.remove());
      assert.equal(await mutedAtOf(`conversations/alice/${chat}`), null);
    }
  });

  it('should let Dave mute the group he left', async () => {
    await assertSucceeds(db(DAVE).ref(`conversations/dave/${G}/mutedAt`).set(NOW));
  });

  it('should let Alice mute a read-only 1:1 and a 1:1 with a block', async () => {
    await assertSucceeds(db(ALICE).ref(`conversations/alice/${AC}/mutedAt`).set(NOW));
    await assertSucceeds(db(ALICE).ref(`conversations/alice/${AF}/mutedAt`).set(NOW));
  });

  it('should deny a client mutedAt in the past, in the future, as text or as a boolean', async () => {
    const mutedAt = db(ALICE).ref(`conversations/alice/${AB}/mutedAt`);
    for (const value of [1, Date.now() + 60 * 60 * 1000, 'agora', true]) {
      await assertFails(mutedAt.set(value));
    }
  });

  it('should deny muting a conversation without a summary', async () => {
    await assertFails(db(ALICE).ref('conversations/alice/alice_eve/mutedAt').set(NOW));
  });

  it('should deny Eve, an anonymous user and an account with the marker', async () => {
    await assertFails(db(EVE).ref(`conversations/alice/${AB}/mutedAt`).set(NOW));
    await assertFails(db(EVE).ref(`conversations/eve/${G}/mutedAt`).set(NOW));
    await assertFails(anonDb().ref(`conversations/alice/${AB}/mutedAt`).set(NOW));
    await seed({ 'deletedUsers/alice': { deletedAt: 5 } });
    await assertFails(db(ALICE).ref(`conversations/alice/${AB}/mutedAt`).set(NOW));
  });

  it("should deny Bob writing or removing Alice's mutedAt, alone or with W11", async () => {
    const aliceMutedAt = `conversations/alice/${AB}/mutedAt`;
    await assertFails(db(BOB).ref(aliceMutedAt).set(NOW));
    await assertFails(db(BOB).ref().update({ ...w11(BOB, ALICE, 'm2'), [aliceMutedAt]: NOW }));
    await seedMuted(`conversations/alice/${AB}`);
    await assertFails(db(BOB).ref(aliceMutedAt).remove());
    await assertFails(db(BOB).ref().update({ ...w11(BOB, ALICE, 'm3'), [aliceMutedAt]: null }));
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
  });

  it('should accept Bob muting his own summary in the same update as his W11', async () => {
    await assertSucceeds(
      db(BOB).ref().update({ ...w11(BOB, ALICE, 'm2'), [`conversations/bob/${AB}/mutedAt`]: NOW }),
    );
  });
});

describe("the writes of today keep mutedAt (BR-MUT-005, rules-design §41)", () => {
  it("should keep Alice's mutedAt on Bob's W11", async () => {
    await seedMuted(`conversations/alice/${AB}`);
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2')));
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
    assert.equal(await readRaw(`conversations/alice/${AB}/unreadCount`), 1);
  });

  it("should keep Alice's mutedAt on Bob's W12", async () => {
    await seedMuted(`conversations/alice/${G}`);
    await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL, FRANK], 'm2')));
    assert.equal(await mutedAtOf(`conversations/alice/${G}`), MUTED_AT);
  });

  it("should keep Alice's mutedAt on Bob's W13 (image)", async () => {
    await seedMuted(`conversations/alice/${AB}`);
    await assertSucceeds(db(BOB).ref().update(w13('m2')));
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
  });

  it("should keep Alice's mutedAt on Bob's W14 (edit) and W15 (delete for all)", async () => {
    await seedMuted(`conversations/alice/${AB}`);
    await assertSucceeds(db(BOB).ref().update(w14()));
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
    await assertSucceeds(
      db(BOB).ref().update(
        buildDeleteForAllUpdate({
          chatId: AB,
          message: { id: 'm1', senderUid: BOB.uid, type: 'text', createdAt: lastMessageAt },
          summaryUids: [ALICE.uid, BOB.uid],
          serverTimestamp: NOW,
        }),
      ),
    );
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
  });

  it("should keep Dave's mutedAt when Alice readmits him (W21)", async () => {
    await seedMuted(`conversations/dave/${G}`);
    const changes = buildAddMembersUpdate({
      groupId: G,
      myUid: ALICE.uid,
      groupName: GROUP_NAME,
      people: [{ uid: DAVE.uid, name: DAVE.name, messageId: 'm2' }],
      otherActiveUids: activeExcept(ALICE),
    });
    await assertSucceeds(db(ALICE).ref().update(changes));
    assert.equal(await mutedAtOf(`conversations/dave/${G}`), MUTED_AT);
    assert.equal(await readRaw(`conversations/dave/${G}/lastMessageId`), 'm2');
  });

  it("should keep Bob's mutedAt when Alice removes him (W22) and Carol's when she renames (W24)", async () => {
    await seedMuted(`conversations/bob/${G}`, `conversations/carol/${G}`);
    await assertSucceeds(
      db(ALICE).ref().update(
        buildRemoveMemberUpdate({
          groupId: G,
          messageId: 'm2',
          myUid: ALICE.uid,
          targetUid: BOB.uid,
          otherActiveUids: activeExcept(ALICE, BOB),
        }),
      ),
    );
    assert.equal(await mutedAtOf(`conversations/bob/${G}`), MUTED_AT);
    await assertSucceeds(
      db(ALICE).ref().update(
        buildRenameGroupUpdate({
          groupId: G,
          messageId: 'm3',
          myUid: ALICE.uid,
          name: 'Projeto novo',
          otherActiveUids: activeExcept(ALICE, BOB),
        }),
      ),
    );
    assert.equal(await mutedAtOf(`conversations/carol/${G}`), MUTED_AT);
  });

  it("should keep Alice's mutedAt when she archives, unarchives (W18) and clears the conversation (W19)", async () => {
    await seedMuted(`conversations/alice/${AB}`);
    const archivedAt = db(ALICE).ref(`conversations/alice/${AB}/archivedAt`);
    await assertSucceeds(archivedAt.set(NOW));
    await assertSucceeds(archivedAt.remove());
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
    await assertSucceeds(
      db(ALICE).ref().update(buildClearConversationUpdate(ALICE.uid, AB, NOW)),
    );
    assert.equal(await mutedAtOf(`conversations/alice/${AB}`), MUTED_AT);
  });
});
