// STEP-MEN-01 (DM-16): `messages/{g}/{m}/mentions`, mapa uid → nome escrito,
// só em texto de grupo, de membros ativos, nunca o autor, nunca quem o autor
// bloqueou, com "@" + nome no texto; muda só na edição (W14, prazo e autor) e
// some no apagar para todos (W15) (rules-tests.md §14.3, rules-design §43).
// Namespace próprio do emulador (demo-teams-mentions), com o mesmo
// database.rules.json. Rodam SOMENTE no Firebase Emulator:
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
const { buildEditMessageUpdate } = await import('../src/lib/message-edit.ts');
const { buildDeleteForAllUpdate } = await import('../src/lib/message-delete.ts');

const NOW = { '.sv': 'timestamp' };
const INC = { '.sv': { increment: 1 } };
const MINUTE = 60 * 1000;

const NAMESPACE = 'demo-teams-mentions';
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
/** Membros ativos de G. */
const ACTIVE = [ALICE, BOB, CAROL, FRANK];

/** 1:1 de Alice e Bob (contatos). */
const AB = 'alice_bob';
/** G: Alice admin; Bob, Carol e Frank ativos; Dave saiu; Alice bloqueou Frank; Eve fora. */
const G = '-Nabc-defGHIJ0123456';
const GROUP_NAME = 'Projeto';
const THUMB = 'data:image/jpeg;base64,' + 'A'.repeat(200);
const FULL = 'data:image/jpeg;base64,' + 'A'.repeat(2000);

let env: RulesTestEnvironment;
let seededAt = 0;

const db = (user: TestUser) =>
  env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);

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

const minutesAgo = (minutes: number) => seededAt - minutes * MINUTE;
const emailKey = (email: string) => email.toLowerCase().replace(/\./g, ',');
const summary = (extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: '',
  lastMessageType: 'system',
  lastSenderUid: ALICE.uid,
  updatedAt: 100,
  unreadCount: 0,
  ...extra,
});

/**
 * Mensagens de Alice no grupo: `mentioned` (1 min, "@Bob oi" com Bob
 * mencionado), `plain` (1 min, sem menções) e `old` (16 min, fora do prazo).
 */
async function seedWorld() {
  seededAt = Date.now();
  const data: Record<string, unknown> = {
    [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    [`contacts/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    [`blocks/${ALICE.uid}/${FRANK.uid}`]: { name: FRANK.name, email: FRANK.email, createdAt: 1 },
    [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
    [`messages/${G}/m1`]: { senderUid: ALICE.uid, type: 'system', event: 'groupCreated', createdAt: 100 },
    [`messages/${G}/mentioned`]: {
      senderUid: ALICE.uid,
      type: 'text',
      text: '@Bob oi',
      mentions: { bob: 'Bob' },
      createdAt: minutesAgo(1),
    },
    [`messages/${G}/plain`]: { senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: minutesAgo(1) },
    [`messages/${G}/old`]: {
      senderUid: ALICE.uid,
      type: 'text',
      text: '@Bob velha',
      mentions: { bob: 'Bob' },
      createdAt: minutesAgo(16),
    },
    [`chatMembers/${G}/alice`]: { role: 'admin', joinedAt: 100, name: ALICE.name },
    [`chatMembers/${G}/bob`]: { role: 'member', joinedAt: 100, name: BOB.name },
    [`chatMembers/${G}/carol`]: { role: 'member', joinedAt: 100, name: CAROL.name },
    [`chatMembers/${G}/frank`]: { role: 'member', joinedAt: 100, name: FRANK.name },
    [`chatMembers/${G}/dave`]: { role: 'member', joinedAt: 100, leftAt: 150, name: DAVE.name },
    [`messages/${AB}/m1`]: { senderUid: BOB.uid, type: 'text', text: 'oi', createdAt: minutesAgo(2) },
    [`conversations/alice/${AB}`]: summary({
      lastMessage: 'oi', lastMessageType: 'text', lastSenderUid: BOB.uid,
      updatedAt: minutesAgo(2), name: BOB.name, email: BOB.email,
    }),
    [`conversations/bob/${AB}`]: summary({
      lastMessage: 'oi', lastMessageType: 'text', lastSenderUid: BOB.uid,
      updatedAt: minutesAgo(2), name: ALICE.name, email: ALICE.email,
    }),
  };
  for (const user of EVERYONE) {
    data[`users/${user.uid}`] = { name: user.name, email: user.email, createdAt: 1 };
    data[`userEmails/${emailKey(user.email)}`] = user.uid;
  }
  for (const user of [...ACTIVE, DAVE]) {
    data[`conversations/${user.uid}/${G}`] = summary({ name: GROUP_NAME });
  }
  await seed(data);
}

/** W12 como o app grava (`buildGroupSendUpdate`): mensagem, prévias, +1 e o fim do "digitando". */
function w12(
  sender: TestUser,
  text: string,
  mentions: unknown,
  messageId = 'new',
): Record<string, unknown> {
  const recipients = ACTIVE.filter(user => user !== sender);
  const changes: Record<string, unknown> = {
    [`messages/${G}/${messageId}`]: {
      type: 'text',
      senderUid: sender.uid,
      text,
      ...(mentions === undefined ? {} : { mentions }),
      createdAt: NOW,
    },
    [`typing/${G}/${sender.uid}`]: null,
  };
  const preview = (owner: TestUser) => {
    const path = `conversations/${owner.uid}/${G}`;
    changes[`${path}/lastMessageId`] = messageId;
    changes[`${path}/lastMessage`] = text;
    changes[`${path}/lastMessageType`] = 'text';
    changes[`${path}/lastSenderUid`] = sender.uid;
    changes[`${path}/updatedAt`] = NOW;
  };
  preview(sender);
  changes[`conversations/${sender.uid}/${G}/unreadCount`] = 0;
  for (const recipient of recipients) {
    preview(recipient);
    changes[`conversations/${recipient.uid}/${G}/unreadCount`] = INC;
  }
  return changes;
}

/** W13 de Alice no grupo (imagem com legenda "@Bob praia"), com ou sem `mentions` forçado. */
function w13(messageId: string, withMentions: boolean): Record<string, unknown> {
  const changes = w12(ALICE, '@Bob praia', undefined, messageId);
  for (const owner of ACTIVE) {
    changes[`conversations/${owner.uid}/${G}/lastMessageType`] = 'image';
  }
  changes[`messages/${G}/${messageId}`] = {
    type: 'image',
    senderUid: ALICE.uid,
    text: '@Bob praia',
    image: { thumbnail: THUMB, width: 640, height: 480 },
    ...(withMentions ? { mentions: { bob: 'Bob' } } : {}),
    createdAt: NOW,
  };
  changes[`attachments/${G}/${messageId}`] = FULL;
  return changes;
}

/** W14 de grupo como o app grava (mesmo `buildEditMessageUpdate`), numa mensagem que não é a última. */
const w14 = (messageId: string, text: string, mentions?: Record<string, string> | null) =>
  buildEditMessageUpdate({
    chatId: G,
    messageId,
    text,
    summaryUids: [],
    serverTimestamp: NOW,
    mentions,
  });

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

describe('W12 com menções (FR-MEN-001, BR-MEN-004)', () => {
  it('should let Alice mention Bob and Carol with the names as written', async () => {
    await assertSucceeds(
      db(ALICE).ref().update(w12(ALICE, '@Bob e @Carol, revisem', { bob: 'Bob', carol: 'Carol' })),
    );
    assert.deepEqual(await readRaw(`messages/${G}/new/mentions`), { bob: 'Bob', carol: 'Carol' });
  });

  it('should keep sending messages without mentions (W12 de hoje)', async () => {
    await assertSucceeds(db(ALICE).ref().update(w12(ALICE, 'Oi', undefined)));
  });

  it('should let Frank (blocked by Alice) mention Alice: the rule does not reveal the block (D-P6-6)', async () => {
    await assertSucceeds(db(FRANK).ref().update(w12(FRANK, '@Alice oi', { alice: 'Alice' })));
  });

  it('should reject a W12 with mentions written by a non-member (Eve) or by a member who left (Dave)', async () => {
    await assertFails(db(EVE).ref().update(w12(EVE, '@Bob oi', { bob: 'Bob' }, 'byEve')));
    await assertFails(db(DAVE).ref().update(w12(DAVE, '@Bob oi', { bob: 'Bob' }, 'byDave')));
  });

  it('should write the message without mentions for an empty map (it is not stored)', async () => {
    await assertSucceeds(db(ALICE).ref().update(w12(ALICE, 'Oi', {})));
    assert.equal(await readRaw(`messages/${G}/new/mentions`), null);
  });

  describe('quem não pode ser mencionado', () => {
    it('should reject the author mentioning herself', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Alice oi', { alice: 'Alice' })));
    });

    it('should reject a member who left (Dave)', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Dave oi', { dave: 'Dave' })));
    });

    it('should reject a non-member (Eve)', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Eve oi', { eve: 'Eve' })));
    });

    it('should reject a member the author blocked (Frank)', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Frank oi', { frank: 'Frank' })));
    });

    it('should reject a mentioned member who deleted the account', async () => {
      await seed({
        [`deletedUsers/${CAROL.uid}`]: { deletedAt: 5 },
        [`chatMembers/${G}/carol/leftAt`]: 200,
      });
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Carol oi', { carol: 'Carol' })));
    });

    it('should reject unblocking Frank and mentioning him in the same update (old state counts)', async () => {
      await assertFails(
        db(ALICE).ref().update({
          ...w12(ALICE, '@Frank oi', { frank: 'Frank' }),
          [`blocks/${ALICE.uid}/${FRANK.uid}`]: null,
        }),
      );
    });

    it('should reject clearing the leftAt of Dave and mentioning him in the same update', async () => {
      await assertFails(
        db(ALICE).ref().update({
          ...w12(ALICE, '@Dave oi', { dave: 'Dave' }),
          [`chatMembers/${G}/dave/leftAt`]: null,
        }),
      );
    });

    it('should reject the whole message when one of the mentions is not allowed', async () => {
      await assertFails(
        db(ALICE).ref().update(w12(ALICE, '@Bob e @Dave', { bob: 'Bob', dave: 'Dave' })),
      );
    });

    it('should reject keys that are not members (no count limit in the rules, D-P6-5)', async () => {
      const text = Array.from({ length: 20 }, (_unused, personIndex) => `@p${personIndex}`).join(' ');
      const mentions = Object.fromEntries(
        Array.from({ length: 20 }, (_unused, personIndex) => [`p${personIndex}`, `p${personIndex}`]),
      );
      await assertFails(db(ALICE).ref().update(w12(ALICE, text, mentions)));
    });
  });

  describe('formato', () => {
    it('should reject a nested object instead of the name', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Bob oi', { bob: { name: 'Bob' } })));
    });

    it('should reject a name that is not in the text', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, 'oi Bob', { bob: 'Bob' })));
    });

    it('should reject a `true` value instead of the name', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Bob oi', { bob: true })));
    });

    it('should reject a scalar mentions field', async () => {
      await assertFails(db(ALICE).ref().update(w12(ALICE, '@Bob oi', 'bob')));
    });

    it('should reject a name over 60 characters', async () => {
      const name = 'B'.repeat(61);
      await assertFails(db(ALICE).ref().update(w12(ALICE, `@${name}`, { bob: name })));
    });
  });

  describe('só em texto de grupo (BR-MEN-001)', () => {
    it('should reject mentions in a 1:1 chat (W11)', async () => {
      const preview = (owner: TestUser) => ({
        [`conversations/${owner.uid}/${AB}/lastMessageId`]: 'd1',
        [`conversations/${owner.uid}/${AB}/lastMessage`]: '@Bob oi',
        [`conversations/${owner.uid}/${AB}/lastMessageType`]: 'text',
        [`conversations/${owner.uid}/${AB}/lastSenderUid`]: ALICE.uid,
        [`conversations/${owner.uid}/${AB}/updatedAt`]: NOW,
      });
      const w11 = (mentions?: Record<string, string>) => ({
        [`messages/${AB}/d1`]: {
          senderUid: ALICE.uid,
          type: 'text',
          text: '@Bob oi',
          ...(mentions === undefined ? {} : { mentions }),
          createdAt: NOW,
        },
        ...preview(ALICE),
        ...preview(BOB),
        [`conversations/${BOB.uid}/${AB}/unreadCount`]: INC,
        [`conversations/${BOB.uid}/${AB}/name`]: ALICE.name,
        [`conversations/${BOB.uid}/${AB}/email`]: ALICE.email,
        [`conversations/${ALICE.uid}/${AB}/unreadCount`]: 0,
      });
      await assertSucceeds(db(ALICE).ref().update(w11()));
      await env.withSecurityRulesDisabled(async context => {
        await context.database(DB_URL).ref(`messages/${AB}/d1`).remove();
      });
      await assertFails(db(ALICE).ref().update(w11({ bob: 'Bob' })));
    });

    it('should reject mentions in a group image caption (W13)', async () => {
      await assertSucceeds(db(ALICE).ref().update(w13('img1', false)));
      await assertFails(db(ALICE).ref().update(w13('img2', true)));
    });
  });
});

describe('W14 de grupo com menções (FR-MEN-004, BR-MEN-008)', () => {
  it('should let Alice add Carol to the mentions within the window', async () => {
    await assertSucceeds(
      db(ALICE).ref().update(w14('mentioned', '@Bob e @Carol oi', { bob: 'Bob', carol: 'Carol' })),
    );
    assert.deepEqual(await readRaw(`messages/${G}/mentioned/mentions`), { bob: 'Bob', carol: 'Carol' });
  });

  it('should let Alice remove every mention with null', async () => {
    await assertSucceeds(db(ALICE).ref().update(w14('mentioned', 'oi', null)));
    assert.equal(await readRaw(`messages/${G}/mentioned/mentions`), null);
  });

  it('should let Alice mention someone in a message that had no mentions', async () => {
    await assertSucceeds(db(ALICE).ref().update(w14('plain', '@Bob oi', { bob: 'Bob' })));
  });

  it('should reject changing mentions without editedAt', async () => {
    await assertFails(
      db(ALICE).ref(`messages/${G}/mentioned/mentions`).set({ bob: 'Bob', carol: 'Carol' }),
    );
  });

  it('should reject Bob changing the mentions of Alice', async () => {
    await assertFails(db(BOB).ref().update(w14('mentioned', '@Bob e @Carol oi', { bob: 'Bob', carol: 'Carol' })));
  });

  it('should reject an edit outside the 15 minutes', async () => {
    await assertFails(db(ALICE).ref().update(w14('old', '@Carol velha', { carol: 'Carol' })));
  });

  it('should reject an edit by an author who left the group', async () => {
    await seed({ [`chatMembers/${G}/alice/leftAt`]: Date.now() });
    await assertFails(db(ALICE).ref().update(w14('mentioned', 'oi', null)));
  });

  it('should reject an edit mentioning someone who cannot be mentioned', async () => {
    await assertFails(db(ALICE).ref().update(w14('mentioned', '@Dave oi', { dave: 'Dave' })));
    await assertFails(db(ALICE).ref().update(w14('mentioned', '@Frank oi', { frank: 'Frank' })));
  });

  it('should accept an old-app edit (only text and editedAt) of a message without mentions', async () => {
    await assertSucceeds(db(ALICE).ref().update(w14('plain', 'oi, corrigido')));
    assert.equal(await readRaw(`messages/${G}/plain/mentions`), null);
  });

  it('should reject writing mentions and editedAt on a message already deleted for everyone', async () => {
    await seed({
      [`messages/${G}/gone`]: {
        senderUid: ALICE.uid,
        type: 'text',
        createdAt: minutesAgo(1),
        deletedAt: minutesAgo(1) + 1000,
      },
    });
    await assertFails(
      db(ALICE).ref().update({
        [`messages/${G}/gone/mentions`]: { bob: 'Bob' },
        [`messages/${G}/gone/editedAt`]: NOW,
      }),
    );
  });

  it('should reject an edit that keeps a name no longer in the new text', async () => {
    await assertFails(db(ALICE).ref().update(w14('mentioned', 'oi', { bob: 'Bob' })));
  });

  describe('V17: gravar só o texto não reavalia as menções irmãs', () => {
    beforeEach(async () => {
      await seed({
        [`messages/${G}/mentioned/text`]: '@Bob e @Carol oi',
        [`messages/${G}/mentioned/mentions/carol`]: 'Carol',
        [`chatMembers/${G}/carol/leftAt`]: Date.now(),
      });
    });

    it('should accept an old-app edit with only text and editedAt after Carol left', async () => {
      await assertSucceeds(db(ALICE).ref().update(w14('mentioned', '@Bob e @Carol, revisem')));
    });

    it('should reject rewriting the map with Carol after she left', async () => {
      await assertFails(
        db(ALICE).ref().update(w14('mentioned', '@Bob e @Carol oi!', { bob: 'Bob', carol: 'Carol' })),
      );
    });
  });
});

describe('W15 numa mensagem com menções (BR-MEN-008)', () => {
  const deleteForAll = () =>
    buildDeleteForAllUpdate({
      chatId: G,
      message: { id: 'mentioned', senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(1) },
      summaryUids: [],
      serverTimestamp: NOW,
    });

  it('should remove text and mentions when the whole node is written', async () => {
    await assertSucceeds(db(ALICE).ref().update(deleteForAll()));
    assert.equal(await readRaw(`messages/${G}/mentioned/mentions`), null);
    assert.equal(await readRaw(`messages/${G}/mentioned/text`), null);
  });

  it('should accept an old-app delete for everyone of a message without mentions', async () => {
    await assertSucceeds(
      db(ALICE).ref().update(
        buildDeleteForAllUpdate({
          chatId: G,
          message: { id: 'plain', senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(1) },
          summaryUids: [],
          serverTimestamp: NOW,
        }),
      ),
    );
  });

  it('should reject deleting for everyone while keeping the mentions (isolated fields)', async () => {
    await assertFails(
      db(ALICE).ref().update({
        [`messages/${G}/mentioned/deletedAt`]: NOW,
        [`messages/${G}/mentioned/text`]: null,
      }),
    );
  });
});
