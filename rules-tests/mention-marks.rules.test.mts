// STEP-MEN-02 (DM-16): marca de menção `lastMentionAt` + `lastMentionBy` no
// resumo do mencionado, gravada pelo autor só no W12 da mensagem que o
// menciona; o dono só apaga (os dois juntos) no W17 e no W19 (rules-tests.md
// §14.4, rules-design §44). O W30 com a marca semeada fica em
// account-deletion.rules.test.mts. Namespace próprio do emulador
// (demo-teams-mention-marks), com o mesmo database.rules.json. Rodam SOMENTE
// no Firebase Emulator:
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
const { buildMarkAsReadUpdate } = await import('../src/lib/read-receipts.ts');
const { buildClearConversationUpdate } = await import('../src/lib/clear-conversation.ts');
const { buildRemoveMemberUpdate } = await import('../src/modules/groups/group.writes.ts');

const NOW = { '.sv': 'timestamp' };
const INC = { '.sv': { increment: 1 } };
const MARKED_AT = 50;

const NAMESPACE = 'demo-teams-mention-marks';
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
const EVERYONE = [ALICE, BOB, CAROL, DAVE];
/** Membros ativos de G. */
const ACTIVE = [ALICE, BOB, CAROL];

/** G: Alice admin; Bob e Carol ativos; Dave saiu. */
const G = '-Nabc-defGHIJ0123456';
const AB = 'alice_bob';
const GROUP_NAME = 'Projeto';

let env: RulesTestEnvironment;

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

const summary = (extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: '',
  lastMessageType: 'system',
  lastSenderUid: ALICE.uid,
  updatedAt: 100,
  unreadCount: 0,
  name: GROUP_NAME,
  ...extra,
});

async function seedWorld() {
  const data: Record<string, unknown> = {
    [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
    [`messages/${G}/m1`]: { senderUid: ALICE.uid, type: 'system', event: 'groupCreated', createdAt: 100 },
    // Mensagem recente de Alice que menciona Bob (para a edição no prazo).
    [`messages/${G}/recent`]: {
      senderUid: ALICE.uid,
      type: 'text',
      text: '@Bob oi',
      mentions: { bob: 'Bob' },
      createdAt: Date.now() - 60 * 1000,
    },
    [`chatMembers/${G}/alice`]: { role: 'admin', joinedAt: 100, name: ALICE.name },
    [`chatMembers/${G}/bob`]: { role: 'member', joinedAt: 100, name: BOB.name },
    [`chatMembers/${G}/carol`]: { role: 'member', joinedAt: 100, name: CAROL.name },
    [`chatMembers/${G}/dave`]: { role: 'member', joinedAt: 100, leftAt: 150, name: DAVE.name },
  };
  for (const user of EVERYONE) {
    data[`users/${user.uid}`] = { name: user.name, email: user.email, createdAt: 1 };
    data[`conversations/${user.uid}/${G}`] = summary({ unreadCount: user === ALICE ? 0 : 2 });
  }
  await seed(data);
}

/** A marca de Alice já gravada no resumo de Bob (o estado depois de um W12 com menção). */
const seedBobMark = () =>
  seed({
    [`conversations/bob/${G}/lastMentionAt`]: MARKED_AT,
    [`conversations/bob/${G}/lastMentionBy`]: ALICE.uid,
  });

/**
 * W12 como o app grava (`buildGroupSendUpdate`): mensagem, prévias, +1, o fim
 * do "digitando" e, para cada mencionado ativo, a marca no resumo dele.
 */
function w12(
  sender: TestUser,
  text: string,
  mentions: Record<string, string> | undefined,
  messageId = 'new',
): Record<string, unknown> {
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
  for (const recipient of ACTIVE.filter(user => user !== sender)) {
    preview(recipient);
    changes[`conversations/${recipient.uid}/${G}/unreadCount`] = INC;
    if (mentions?.[recipient.uid] !== undefined) {
      changes[`conversations/${recipient.uid}/${G}/lastMentionAt`] = NOW;
      changes[`conversations/${recipient.uid}/${G}/lastMentionBy`] = sender.uid;
    }
  }
  return changes;
}

const mark = (owner: TestUser, by: unknown, at: unknown = NOW) => ({
  [`conversations/${owner.uid}/${G}/lastMentionAt`]: at,
  [`conversations/${owner.uid}/${G}/lastMentionBy`]: by,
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

describe('W12 com marca (FR-MEN-003, BR-MEN-007)', () => {
  it('should let Alice mark Bob when her new message mentions him', async () => {
    await assertSucceeds(db(ALICE).ref().update(w12(ALICE, '@Bob oi', { bob: 'Bob' })));
    assert.equal(typeof (await readRaw(`conversations/bob/${G}/lastMentionAt`)), 'number');
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), ALICE.uid);
    assert.equal(await readRaw(`conversations/carol/${G}/lastMentionAt`), null);
  });

  it('should let Carol replace the mark of Bob with a new mention', async () => {
    await seedBobMark();
    await assertSucceeds(db(CAROL).ref().update(w12(CAROL, '@Bob olha', { bob: 'Bob' })));
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), CAROL.uid);
  });

  it('should keep the mark of Bob on an ordinary message from Carol', async () => {
    await seedBobMark();
    await assertSucceeds(db(CAROL).ref().update(w12(CAROL, 'oi', undefined)));
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), MARKED_AT);
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), ALICE.uid);
  });

  describe('quem não pode receber a marca', () => {
    it('should reject the mark in the summary of a member the message does not mention (Carol)', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w12(ALICE, '@Bob oi', { bob: 'Bob' }), ...mark(CAROL, ALICE.uid) }),
      );
    });

    it('should reject the mark in the summary of a member who left (Dave)', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w12(ALICE, '@Bob oi', { bob: 'Bob' }), ...mark(DAVE, ALICE.uid) }),
      );
    });

    it('should reject the author marking her own summary', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w12(ALICE, '@Bob oi', { bob: 'Bob' }), ...mark(ALICE, ALICE.uid) }),
      );
    });

    it('should reject Bob writing his own mark', async () => {
      await assertFails(db(BOB).ref().update(mark(BOB, ALICE.uid)));
    });
  });

  describe('marca forjada', () => {
    it('should reject a lastMentionBy different from the author', async () => {
      const changes = { ...w12(ALICE, '@Bob oi', { bob: 'Bob' }), ...mark(BOB, CAROL.uid) };
      await assertFails(db(ALICE).ref().update(changes));
    });

    it('should reject only lastMentionAt or only lastMentionBy', async () => {
      const base = w12(ALICE, '@Bob oi', undefined);
      await assertFails(
        db(ALICE).ref().update({ ...base, [`messages/${G}/new`]: { type: 'text', senderUid: ALICE.uid, text: '@Bob oi', mentions: { bob: 'Bob' }, createdAt: NOW }, [`conversations/bob/${G}/lastMentionAt`]: NOW }),
      );
      await assertFails(
        db(ALICE).ref().update({ ...base, [`messages/${G}/new`]: { type: 'text', senderUid: ALICE.uid, text: '@Bob oi', mentions: { bob: 'Bob' }, createdAt: NOW }, [`conversations/bob/${G}/lastMentionBy`]: ALICE.uid }),
      );
    });

    it('should reject a lastMentionAt chosen by the client', async () => {
      const changes = { ...w12(ALICE, '@Bob oi', { bob: 'Bob' }), ...mark(BOB, ALICE.uid, 123) };
      await assertFails(db(ALICE).ref().update(changes));
    });

    it('should reject the mark on a new message without mentions', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w12(ALICE, 'Bob oi', undefined), ...mark(BOB, ALICE.uid) }),
      );
    });

    it('should reject the mark without a new message (a non-author writing it alone)', async () => {
      await assertFails(db(CAROL).ref().update(mark(BOB, CAROL.uid)));
      await assertFails(db(ALICE).ref().update(mark(BOB, ALICE.uid)));
    });

    it('should reject the mark in an edit (W14, Q-MEN-5 = A)', async () => {
      const edit = buildEditMessageUpdate({
        chatId: G,
        messageId: 'recent',
        text: '@Bob oi!',
        summaryUids: [],
        serverTimestamp: NOW,
        mentions: { bob: 'Bob' },
      });
      await assertSucceeds(db(ALICE).ref().update(edit));
      await assertFails(db(ALICE).ref().update({ ...edit, ...mark(BOB, ALICE.uid) }));
    });
  });

  describe('outro membro não apaga nem troca a marca', () => {
    it('should reject Carol removing the mark of Bob in her W12', async () => {
      await seedBobMark();
      await assertFails(db(CAROL).ref().update({ ...w12(CAROL, 'oi', undefined), ...mark(BOB, null, null) }));
    });

    it('should reject Carol taking over the mark of Bob without mentioning him', async () => {
      await seedBobMark();
      await assertFails(db(CAROL).ref().update({ ...w12(CAROL, 'oi', undefined), ...mark(BOB, CAROL.uid) }));
    });
  });
});

describe('o dono apaga a marca (W17, W19)', () => {
  beforeEach(seedBobMark);

  it('should let Bob clear it when opening the group (W17)', async () => {
    await assertSucceeds(
      db(BOB).ref().update(
        buildMarkAsReadUpdate({ uid: BOB.uid, chatId: G, withReadReceipt: false, serverTimestamp: NOW }),
      ),
    );
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), null);
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), null);
    assert.equal(await readRaw(`conversations/bob/${G}/unreadCount`), 0);
  });

  it('should let Bob clear it after leaving the group (W17 read-only)', async () => {
    await seed({ [`chatMembers/${G}/bob/leftAt`]: 200 });
    await assertSucceeds(
      db(BOB).ref().update(
        buildMarkAsReadUpdate({ uid: BOB.uid, chatId: G, withReadReceipt: false, serverTimestamp: NOW }),
      ),
    );
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), null);
  });

  it('should let Bob clear it with "Apagar conversa" (W19)', async () => {
    await assertSucceeds(db(BOB).ref().update(buildClearConversationUpdate(BOB.uid, G, NOW)));
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), null);
  });

  it('should reject Bob clearing only lastMentionAt («MENTION_PAIR»)', async () => {
    await assertFails(db(BOB).ref(`conversations/bob/${G}/lastMentionAt`).remove());
  });

  it('should reject Bob writing a new value himself', async () => {
    await assertFails(db(BOB).ref().update(mark(BOB, BOB.uid)));
  });
});

describe('notas do arquiteto (STEP-MEN-02)', () => {
  const without = (changes: Record<string, unknown>, path: string) => {
    const copy = { ...changes };
    delete copy[path];
    return copy;
  };

  describe('marca pela metade num W12 que menciona Bob', () => {
    beforeEach(seedBobMark);

    it('should reject Carol writing only lastMentionBy and keeping the old lastMentionAt', async () => {
      const changes = without(
        w12(CAROL, '@Bob olha', { bob: 'Bob' }),
        `conversations/bob/${G}/lastMentionAt`,
      );
      await assertFails(db(CAROL).ref().update(changes));
    });

    it('should reject Carol writing only lastMentionAt and keeping lastMentionBy = alice', async () => {
      const changes = without(
        w12(CAROL, '@Bob olha', { bob: 'Bob' }),
        `conversations/bob/${G}/lastMentionBy`,
      );
      await assertFails(db(CAROL).ref().update(changes));
    });
  });

  it('should reject a mark when the preview points to another new message without mentions', async () => {
    const changes = {
      ...w12(ALICE, 'oi', undefined, 'y'),
      [`messages/${G}/x`]: {
        type: 'text',
        senderUid: ALICE.uid,
        text: '@Bob oi',
        mentions: { bob: 'Bob' },
        createdAt: NOW,
      },
      ...mark(BOB, ALICE.uid),
    };
    await assertFails(db(ALICE).ref().update(changes));
  });

  it('should reject a mark on a 1:1 summary', async () => {
    await seed({
      [`contacts/alice/bob`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
      [`contacts/bob/alice`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
      [`messages/${AB}/m1`]: { senderUid: BOB.uid, type: 'text', text: 'oi', createdAt: 100 },
      [`conversations/alice/${AB}`]: summary({
        lastMessage: 'oi', lastMessageType: 'text', lastSenderUid: BOB.uid,
        name: BOB.name, email: BOB.email,
      }),
      [`conversations/bob/${AB}`]: summary({
        lastMessage: 'oi', lastMessageType: 'text', lastSenderUid: BOB.uid,
        name: ALICE.name, email: ALICE.email,
      }),
    });
    const preview = (owner: TestUser) => ({
      [`conversations/${owner.uid}/${AB}/lastMessageId`]: 'd1',
      [`conversations/${owner.uid}/${AB}/lastMessage`]: 'oi Bob',
      [`conversations/${owner.uid}/${AB}/lastMessageType`]: 'text',
      [`conversations/${owner.uid}/${AB}/lastSenderUid`]: ALICE.uid,
      [`conversations/${owner.uid}/${AB}/updatedAt`]: NOW,
    });
    const w11 = {
      [`messages/${AB}/d1`]: { senderUid: ALICE.uid, type: 'text', text: 'oi Bob', createdAt: NOW },
      ...preview(ALICE),
      ...preview(BOB),
      [`conversations/bob/${AB}/unreadCount`]: INC,
      [`conversations/bob/${AB}/name`]: ALICE.name,
      [`conversations/bob/${AB}/email`]: ALICE.email,
      [`conversations/alice/${AB}/unreadCount`]: 0,
    };
    await assertFails(
      db(ALICE).ref().update({
        ...w11,
        [`conversations/bob/${AB}/lastMentionAt`]: NOW,
        [`conversations/bob/${AB}/lastMentionBy`]: ALICE.uid,
      }),
    );
    await assertSucceeds(db(ALICE).ref().update(w11));
  });

  it("should reject Carol replacing Bob's whole summary with set() without the mark", async () => {
    await seedBobMark();
    await assertFails(
      db(CAROL).ref(`conversations/bob/${G}`).set(summary({ unreadCount: 2 })),
    );
  });

  describe('a marca de Bob sobrevive às outras gravações', () => {
    beforeEach(seedBobMark);

    const expectBobMarkKept = async () => {
      assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), MARKED_AT);
      assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), ALICE.uid);
    };

    it('should keep the mark through W50 (mute), W51 (pin) and W18 (archive, unarchive)', async () => {
      const bobSummary = db(BOB).ref(`conversations/bob/${G}`);
      await assertSucceeds(bobSummary.child('mutedAt').set(NOW));
      await assertSucceeds(bobSummary.child('pinnedAt').set(NOW));
      await assertSucceeds(bobSummary.update({ archivedAt: NOW, pinnedAt: null }));
      await assertSucceeds(bobSummary.update({ archivedAt: null, pinnedAt: null }));
      await assertSucceeds(bobSummary.child('mutedAt').remove());
      await expectBobMarkKept();
    });

    it("should keep the mark when Alice's W14 updates the preview", async () => {
      // A prévia só aceita a mensagem com `updatedAt` = `createdAt` dela («PREVIEW_OK»).
      const lastIsRecent = {
        updatedAt: await readRaw(`messages/${G}/recent/createdAt`),
        lastMessageId: 'recent',
        lastMessage: '@Bob oi',
        lastMessageType: 'text',
        lastSenderUid: ALICE.uid,
      };
      const seeded: Record<string, unknown> = {};
      for (const user of ACTIVE) {
        for (const [field, value] of Object.entries(lastIsRecent)) {
          seeded[`conversations/${user.uid}/${G}/${field}`] = value;
        }
      }
      await seed(seeded);
      await assertSucceeds(
        db(ALICE).ref().update(
          buildEditMessageUpdate({
            chatId: G,
            messageId: 'recent',
            text: '@Bob oi!',
            summaryUids: ACTIVE.map(user => user.uid),
            serverTimestamp: NOW,
            mentions: { bob: 'Bob' },
          }),
        ),
      );
      assert.equal(await readRaw(`conversations/bob/${G}/lastMessage`), '@Bob oi!');
      await expectBobMarkKept();
    });
  });

  it('accepted behaviour (low impact): W22 removing Bob plus a text mentioning him in one update writes the mark, and Bob clears it with his read-only W17', async () => {
    const removal = buildRemoveMemberUpdate({
      groupId: G,
      messageId: 'sys',
      myUid: ALICE.uid,
      targetUid: BOB.uid,
      otherActiveUids: [CAROL.uid],
    });
    await assertSucceeds(
      db(ALICE).ref().update({ ...removal, ...w12(ALICE, '@Bob tchau', { bob: 'Bob' }, 'txt') }),
    );
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), ALICE.uid);
    assert.equal(typeof (await readRaw(`chatMembers/${G}/bob/leftAt`)), 'number');

    await assertSucceeds(
      db(BOB).ref().update(
        buildMarkAsReadUpdate({ uid: BOB.uid, chatId: G, withReadReceipt: false, serverTimestamp: NOW }),
      ),
    );
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionAt`), null);
    assert.equal(await readRaw(`conversations/bob/${G}/lastMentionBy`), null);
  });
});

