// STEP-PRS-03 (W17 completo, `chatReads`, Q-DM-11 = B): confirmação de leitura
// (rules-tests.md §10.2, rules-design §21 e §23). Namespace próprio do emulador,
// com o mesmo database.rules.json, para rodar em paralelo com os outros arquivos
// (rules-design §17). Rodam SOMENTE no emulador:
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

const NAMESPACE = 'demo-teams-reads';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
const DAVE = { uid: 'dave', email: 'dave@example.com', name: 'Dave' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
type TestUser = typeof ALICE;

/** Chat 1:1 de Alice e Bob e o grupo G (Alice, Bob e Carol ativos; Dave saiu). */
const C = 'alice_bob';
const G = 'G0123456789abcdefghi';

let env: RulesTestEnvironment;

const db = (user: TestUser) => env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);

async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async context => {
    await context.database(DB_URL).ref().update(data);
  });
}

const profile = (user: TestUser) => ({ name: user.name, email: user.email, createdAt: 1 });

const summary = (unreadCount: number, extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: 'oi',
  lastMessageType: 'text',
  lastSenderUid: ALICE.uid,
  updatedAt: 10,
  unreadCount,
  ...extra,
});

const receiptsOff = { showPresence: true, showReadReceipts: false, updatedAt: 1 };

async function seedChats() {
  await seed({
    ...Object.fromEntries([ALICE, BOB, CAROL, DAVE, EVE].map(user => [`users/${user.uid}`, profile(user)])),
    [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    [`contacts/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    [`messages/${C}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: 10 },
    [`conversations/${ALICE.uid}/${C}`]: summary(0, { name: BOB.name, email: BOB.email }),
    [`conversations/${BOB.uid}/${C}`]: summary(3, { name: ALICE.name, email: ALICE.email }),
    [`chats/${G}`]: { name: 'Projeto', createdAt: 1, createdBy: ALICE.uid },
    [`chatMembers/${G}/${ALICE.uid}`]: { role: 'admin', joinedAt: 1, name: ALICE.name },
    [`chatMembers/${G}/${BOB.uid}`]: { role: 'member', joinedAt: 1, name: BOB.name },
    [`chatMembers/${G}/${CAROL.uid}`]: { role: 'member', joinedAt: 1, name: CAROL.name },
    [`chatMembers/${G}/${DAVE.uid}`]: { role: 'member', joinedAt: 1, leftAt: 5, name: DAVE.name },
    [`messages/${G}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: 10 },
    [`conversations/${ALICE.uid}/${G}`]: summary(0, { name: 'Projeto' }),
    [`conversations/${BOB.uid}/${G}`]: summary(2, { name: 'Projeto' }),
    [`conversations/${CAROL.uid}/${G}`]: summary(5, { name: 'Projeto' }),
    [`chatReads/${C}/${ALICE.uid}`]: { lastReadAt: 5 },
    [`chatReads/${G}/${ALICE.uid}`]: { lastReadAt: 5 },
    [`chatReads/${G}/${CAROL.uid}`]: { lastReadAt: 5 },
    [`chatReads/${G}/${DAVE.uid}`]: { lastReadAt: 4 },
  });
}

/** W17 como o app grava: zera o contador e, onde posso enviar, o meu `lastReadAt`. */
const w17 = (user: TestUser, chat: string, withRead = true) => ({
  [`conversations/${user.uid}/${chat}/unreadCount`]: 0,
  ...(withRead ? { [`chatReads/${chat}/${user.uid}`]: { lastReadAt: NOW } } : {}),
});

/** Espera o listener ser cancelado pelo servidor (ou não) depois de `change`. */
async function isListenerCancelledAfter(reader: TestUser, path: string, change: () => Promise<void>) {
  const errors: Error[] = [];
  const reference = db(reader).ref(path);
  await new Promise<void>(resolve => {
    reference.on('value', () => resolve(), (error: Error) => errors.push(error));
  });
  await change();
  await new Promise(resolve => setTimeout(resolve, 500));
  reference.off();
  return errors.length === 1;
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
  await seedChats();
});

describe('confirmação de leitura (chatReads, W17, STEP-PRS-03)', () => {
  describe('gravar o próprio lastReadAt', () => {
    it('should accept the full W17 in 1:1 with the server time', async () => {
      await assertSucceeds(db(BOB).ref().update(w17(BOB, C)));
      const stored = (await assertSucceeds(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).get())).val();
      assert.equal(typeof stored.lastReadAt, 'number');
    });

    it('should accept the full W17 in a group', async () => {
      await assertSucceeds(db(BOB).ref().update(w17(BOB, G)));
    });

    it('should let the owner read their own entry', async () => {
      await assertSucceeds(db(ALICE).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it('should still accept the W17 even with my read receipts off (S-PRS-7)', async () => {
      await seed({ [`privacySettings/${BOB.uid}`]: receiptsOff });
      await assertSucceeds(db(BOB).ref().update(w17(BOB, C)));
    });

    it('should deny lastReadAt from the client clock (past or future)', async () => {
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: Date.now() - 1000 }));
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: Date.now() + 60_000 }));
    });

    it('should deny an extra field, a text lastReadAt and a node without lastReadAt', async () => {
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: NOW, extra: 1 }));
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: 'agora' }));
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ other: 1 }));
    });

    it("should deny Bob writing Alice's entry", async () => {
      await assertFails(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).set({ lastReadAt: NOW }));
    });

    it('should deny Eve and a non canonical chat id', async () => {
      await assertFails(db(EVE).ref(`chatReads/${C}/${EVE.uid}`).set({ lastReadAt: NOW }));
      await assertFails(db(BOB).ref(`chatReads/bob_alice/${BOB.uid}`).set({ lastReadAt: NOW }));
    });

    it('should deny an account with the deletedUsers marker', async () => {
      await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: NOW }));
    });
  });

  describe('ler o do outro no 1:1 (BR-PRS-004, BR-PRS-005)', () => {
    it("should let Bob read Alice's entry with the preferences missing", async () => {
      await assertSucceeds(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it("should let Bob read Alice's entry with both preferences on", async () => {
      await seed({
        [`privacySettings/${ALICE.uid}`]: { ...receiptsOff, showReadReceipts: true },
        [`privacySettings/${BOB.uid}`]: { ...receiptsOff, showReadReceipts: true },
      });
      await assertSucceeds(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it('should deny it when Alice turned read receipts off', async () => {
      await seed({ [`privacySettings/${ALICE.uid}`]: receiptsOff });
      await assertFails(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it('should deny it when Bob turned read receipts off (reciprocal)', async () => {
      await seed({ [`privacySettings/${BOB.uid}`]: receiptsOff });
      await assertFails(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it('should deny Eve, Carol (outside the 1:1) and anonymous', async () => {
      await assertFails(db(EVE).ref(`chatReads/${C}/${ALICE.uid}`).get());
      await assertFails(db(CAROL).ref(`chatReads/${C}/${ALICE.uid}`).get());
      await assertFails(env.unauthenticatedContext().database(DB_URL).ref(`chatReads/${C}/${ALICE.uid}`).get());
    });

    it('should deny reading the whole chat node and the root', async () => {
      await assertFails(db(ALICE).ref(`chatReads/${C}`).get());
      await assertFails(db(ALICE).ref('chatReads').get());
    });
  });

  describe('grupo (BR-PRS-006, BR-PRS-008)', () => {
    it("should let an active member read another member's entry", async () => {
      await assertSucceeds(db(BOB).ref(`chatReads/${G}/${ALICE.uid}`).get());
      await assertSucceeds(db(BOB).ref(`chatReads/${G}/${CAROL.uid}`).get());
    });

    it('should deny reading the entry of a member who turned read receipts off', async () => {
      await seed({ [`privacySettings/${CAROL.uid}`]: receiptsOff });
      await assertFails(db(BOB).ref(`chatReads/${G}/${CAROL.uid}`).get());
    });

    it('should deny who left and a non member reading', async () => {
      await assertFails(db(DAVE).ref(`chatReads/${G}/${ALICE.uid}`).get());
      await assertFails(db(EVE).ref(`chatReads/${G}/${ALICE.uid}`).get());
    });

    it('should deny who left writing their own entry (B)', async () => {
      await assertFails(db(DAVE).ref(`chatReads/${G}/${DAVE.uid}`).set({ lastReadAt: NOW }));
    });
  });

  describe('chat somente leitura (Q-DM-11 = B, BR-PRS-011)', () => {
    it("should deny reading the other's entry and writing mine after a block", async () => {
      await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
      await assertFails(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: NOW }));
    });

    it("should deny reading the other's entry and writing mine after the contact was removed", async () => {
      await seed({ [`contacts/${ALICE.uid}/${BOB.uid}`]: null, [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
      await assertFails(db(BOB).ref(`chatReads/${C}/${ALICE.uid}`).get());
      await assertFails(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).set({ lastReadAt: NOW }));
    });

    it('should still accept the W17 with only unreadCount = 0 in a read-only chat', async () => {
      await seed({ [`contacts/${ALICE.uid}/${BOB.uid}`]: null, [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
      await assertFails(db(BOB).ref().update(w17(BOB, C)));
      await assertSucceeds(db(BOB).ref().update(w17(BOB, C, false)));
    });

    it('should let the owner remove their own entry, also read-only and with the marker (W30)', async () => {
      await seed({
        [`chatReads/${C}/${BOB.uid}`]: { lastReadAt: 3 },
        [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
        [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 },
      });
      await assertSucceeds(db(BOB).ref(`chatReads/${C}/${BOB.uid}`).remove());
      await assertSucceeds(db(DAVE).ref(`chatReads/${G}/${DAVE.uid}`).remove());
    });
  });

  describe('listeners abertos', () => {
    it('should cancel the listener when the owner turns read receipts off (W28)', async () => {
      const isCancelled = await isListenerCancelledAfter(BOB, `chatReads/${C}/${ALICE.uid}`, async () => {
        await assertSucceeds(
          db(ALICE).ref(`privacySettings/${ALICE.uid}`).set({ showPresence: true, showReadReceipts: false, updatedAt: NOW }),
        );
      });
      assert.equal(isCancelled, true);
    });

    it('should cancel the listener when the contact is removed (W8)', async () => {
      const isCancelled = await isListenerCancelledAfter(BOB, `chatReads/${C}/${ALICE.uid}`, () =>
        seed({ [`contacts/${ALICE.uid}/${BOB.uid}`]: null, [`contacts/${BOB.uid}/${ALICE.uid}`]: null }),
      );
      assert.equal(isCancelled, true);
    });

    // W9 completo, como o app grava (write-sets W9): bloqueio pela Alice.
    const blockBobByAlice = async () => {
      await assertSucceeds(
        db(ALICE).ref().update({
          [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: NOW },
          [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
          [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
          [`contactRequests/${ALICE.uid}/${BOB.uid}`]: null,
          [`sentRequests/${BOB.uid}/${ALICE.uid}`]: null,
          [`contactRequests/${BOB.uid}/${ALICE.uid}`]: null,
          [`sentRequests/${ALICE.uid}/${BOB.uid}`]: null,
        }),
      );
    };

    it('should cancel the blocked side listener when the block is written with the full W9 map', async () => {
      const isCancelled = await isListenerCancelledAfter(BOB, `chatReads/${C}/${ALICE.uid}`, blockBobByAlice);
      assert.equal(isCancelled, true);
    });

    it('should cancel the blocker side listener when the block is written with the full W9 map', async () => {
      await seed({ [`chatReads/${C}/${BOB.uid}`]: { lastReadAt: 3 } });
      const isCancelled = await isListenerCancelledAfter(ALICE, `chatReads/${C}/${BOB.uid}`, blockBobByAlice);
      assert.equal(isCancelled, true);
    });

    it('should cancel the listener when the reader leaves the group', async () => {
      const isCancelled = await isListenerCancelledAfter(BOB, `chatReads/${G}/${ALICE.uid}`, () =>
        seed({ [`chatMembers/${G}/${BOB.uid}/leftAt`]: 20 }),
      );
      assert.equal(isCancelled, true);
    });
  });

  describe('regressão', () => {
    it('should still accept the W17 with only unreadCount = 0', async () => {
      await assertSucceeds(db(BOB).ref().update(w17(BOB, C, false)));
      await assertSucceeds(db(BOB).ref().update(w17(BOB, G, false)));
    });

    it('should still accept W28 (privacy) and own presence reads', async () => {
      await assertSucceeds(
        db(BOB).ref(`privacySettings/${BOB.uid}`).set({ showPresence: false, showReadReceipts: false, updatedAt: NOW }),
      );
      await assertSucceeds(db(BOB).ref(`privacySettings/${BOB.uid}`).get());
    });
  });
});
