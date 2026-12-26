// STEP-MSG-02 (W14): editar texto, 1:1 e grupo (rules-tests.md §7.1, rules-design §18).
// Namespace próprio do emulador, com o mesmo database.rules.json, para rodar em
// paralelo com os outros arquivos (rules-design §17). Rodam SOMENTE no emulador:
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
const MINUTE = 60 * 1000;

const NAMESPACE = 'demo-teams-edit';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
type TestUser = typeof ALICE;

/** Chat 1:1 de Alice e Bob e o grupo G (Alice admin, Bob e Carol membros). */
const C = 'alice_bob';
const G = 'G0123456789abcdefghi';
const THUMB = 'data:image/jpeg;base64,' + 'A'.repeat(200);
const FULL = 'data:image/jpeg;base64,' + 'A'.repeat(2000);

let env: RulesTestEnvironment;
/** Hora local da semeadura: as mensagens têm 1, 14 e 16 min em relação a ela. */
let seededAt = 0;

const db = (user: TestUser) => env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);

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

const minutesAgo = (minutes: number) => seededAt - minutes * MINUTE;

const textMessage = (sender: TestUser, text: string, minutes: number) => ({
  senderUid: sender.uid,
  type: 'text',
  text,
  createdAt: minutesAgo(minutes),
});

/** Resumo apontando para a mensagem `messageId` de Alice com 1 min ("oi"). */
const summary = (unreadCount: number, extra: Record<string, unknown> = {}) => ({
  lastMessageId: 'm1',
  lastMessage: 'oi',
  lastMessageType: 'text',
  lastSenderUid: ALICE.uid,
  updatedAt: minutesAgo(1),
  unreadCount,
  ...extra,
});

const profile = (user: TestUser) => ({ name: user.name, email: user.email, createdAt: 1 });

/**
 * Alice e Bob contatos; em cada chat, mensagens de Alice com 1 min (m1, a última),
 * 14 min (m14) e 16 min (m16), uma imagem com legenda e uma mensagem de sistema.
 */
async function seedChats() {
  seededAt = Date.now();
  const chatMessages = (chat: string) => ({
    [`messages/${chat}/m1`]: textMessage(ALICE, 'oi', 1),
    [`messages/${chat}/m14`]: textMessage(ALICE, 'antes', 14),
    [`messages/${chat}/m16`]: textMessage(ALICE, 'velha', 16),
    [`messages/${chat}/b1`]: textMessage(BOB, 'do Bob', 2),
    [`messages/${chat}/img`]: {
      senderUid: ALICE.uid,
      type: 'image',
      text: 'praia',
      image: { thumbnail: THUMB, width: 640, height: 480 },
      createdAt: minutesAgo(3),
    },
    [`attachments/${chat}/img`]: FULL,
  });
  await seed({
    [`users/${ALICE.uid}`]: profile(ALICE),
    [`users/${BOB.uid}`]: profile(BOB),
    [`users/${CAROL.uid}`]: profile(CAROL),
    [`users/${EVE.uid}`]: profile(EVE),
    [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    [`contacts/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    ...chatMessages(C),
    [`conversations/${ALICE.uid}/${C}`]: summary(0, { name: BOB.name, email: BOB.email }),
    [`conversations/${BOB.uid}/${C}`]: summary(3, { name: ALICE.name, email: ALICE.email }),
    [`chats/${G}`]: { name: 'Projeto', createdAt: 1, createdBy: ALICE.uid },
    [`chatMembers/${G}/${ALICE.uid}`]: { role: 'admin', joinedAt: 1, name: ALICE.name },
    [`chatMembers/${G}/${BOB.uid}`]: { role: 'member', joinedAt: 1, name: BOB.name },
    [`chatMembers/${G}/${CAROL.uid}`]: { role: 'member', joinedAt: 1, name: CAROL.name },
    ...chatMessages(G),
    [`messages/${G}/sys`]: { senderUid: ALICE.uid, type: 'system', event: 'memberAdded', targetUid: CAROL.uid, createdAt: minutesAgo(4) },
    [`conversations/${ALICE.uid}/${G}`]: summary(0, { name: 'Projeto' }),
    [`conversations/${BOB.uid}/${G}`]: summary(2, { name: 'Projeto' }),
    [`conversations/${CAROL.uid}/${G}`]: summary(5, { name: 'Projeto' }),
  });
}

/** W14 exatamente como o app grava: `text`, `editedAt` e, se é a última, só `lastMessage` dos resumos. */
const w14 = (chat: string, messageId: string, text: string, summaryOwners: readonly TestUser[] = []) => {
  const changes: Record<string, unknown> = {
    [`messages/${chat}/${messageId}/text`]: text,
    [`messages/${chat}/${messageId}/editedAt`]: NOW,
  };
  for (const owner of summaryOwners) {
    changes[`conversations/${owner.uid}/${chat}/lastMessage`] = text;
  }
  return changes;
};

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

describe('editar texto (W14, STEP-MSG-02)', () => {
  describe('o autor dentro do prazo', () => {
    for (const chat of [C, G]) {
      it(`should let Alice edit her own text with 1 and 14 minutes (${chat === C ? '1:1' : 'grupo'})`, async () => {
        await assertSucceeds(db(ALICE).ref().update(w14(chat, 'm1', 'oi, corrigido')));
        await assertSucceeds(db(ALICE).ref().update(w14(chat, 'm14', 'antes, corrigido')));
        assert.equal(await read(`messages/${chat}/m14/text`), 'antes, corrigido');
        assert.equal(typeof (await read(`messages/${chat}/m14/editedAt`)), 'number');
      });
    }

    it('should accept 1.000 characters on edit', async () => {
      await assertSucceeds(db(ALICE).ref().update(w14(C, 'm14', 'a'.repeat(1000))));
    });

    it('should accept editing only an old message, without touching the summaries', async () => {
      await assertSucceeds(db(ALICE).ref().update(w14(C, 'm14', 'novo')));
      assert.equal(await read(`conversations/${BOB.uid}/${C}/lastMessage`), 'oi');
    });
  });

  describe('prévia da última mensagem («PREVIEW_REWRITE»)', () => {
    it("should rewrite Alice's and Bob's previews in 1:1, keeping counter, date and id", async () => {
      await assertSucceeds(db(ALICE).ref().update(w14(C, 'm1', 'olá', [ALICE, BOB])));
      for (const owner of [ALICE, BOB]) {
        assert.equal(await read(`conversations/${owner.uid}/${C}/lastMessage`), 'olá');
        assert.equal(await read(`conversations/${owner.uid}/${C}/lastMessageId`), 'm1');
        assert.equal(await read(`conversations/${owner.uid}/${C}/updatedAt`), minutesAgo(1));
      }
      assert.equal(await read(`conversations/${ALICE.uid}/${C}/unreadCount`), 0);
      assert.equal(await read(`conversations/${BOB.uid}/${C}/unreadCount`), 3);
    });

    it('should rewrite the previews of every active member in the group, keeping the counters', async () => {
      await assertSucceeds(db(ALICE).ref().update(w14(G, 'm1', 'olá', [ALICE, BOB, CAROL])));
      for (const owner of [ALICE, BOB, CAROL]) {
        assert.equal(await read(`conversations/${owner.uid}/${G}/lastMessage`), 'olá');
        assert.equal(await read(`conversations/${owner.uid}/${G}/updatedAt`), minutesAgo(1));
      }
      assert.equal(await read(`conversations/${BOB.uid}/${G}/unreadCount`), 2);
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/unreadCount`), 5);
    });

    it('should reject a preview with a text different from the new one', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w14(C, 'm1', 'olá', [ALICE]), [`conversations/${BOB.uid}/${C}/lastMessage`]: 'falso' }),
      );
    });

    it("should reject the edit with Bob's counter + 1", async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w14(C, 'm1', 'olá', [ALICE, BOB]), [`conversations/${BOB.uid}/${C}/unreadCount`]: INC }),
      );
    });

    it('should reject the rewritten preview with updatedAt = now (order would change)', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...w14(C, 'm1', 'olá', [ALICE, BOB]), [`conversations/${BOB.uid}/${C}/updatedAt`]: NOW }),
      );
    });

    it('should reject rewriting a preview without editing the message in the same operation', async () => {
      await seed({ [`messages/${C}/m1/text`]: 'editado antes', [`messages/${C}/m1/editedAt`]: minutesAgo(1) });
      await assertFails(db(ALICE).ref().update({ [`conversations/${BOB.uid}/${C}/lastMessage`]: 'editado antes' }));
      await assertFails(db(BOB).ref().update({ [`conversations/${BOB.uid}/${C}/lastMessage`]: 'editado antes' }));
      await assertFails(db(ALICE).ref().update({ [`conversations/${ALICE.uid}/${C}/lastMessage`]: 'editado antes' }));
    });

    it('should reject a rewritten preview pointing to another (older) message of mine', async () => {
      await assertFails(
        db(ALICE).ref().update({
          ...w14(C, 'm14', 'antes, corrigido'),
          [`conversations/${BOB.uid}/${C}/lastMessageId`]: 'm14',
          [`conversations/${BOB.uid}/${C}/lastMessage`]: 'antes, corrigido',
          [`conversations/${BOB.uid}/${C}/updatedAt`]: minutesAgo(14),
        }),
      );
    });

    it('should reject the whole W14 when a summary already has another last message (race) and accept the retry with only mine', async () => {
      await seed({
        [`conversations/${BOB.uid}/${C}/lastMessageId`]: 'b1',
        [`conversations/${BOB.uid}/${C}/lastMessage`]: 'do Bob',
        [`conversations/${BOB.uid}/${C}/lastSenderUid`]: BOB.uid,
        [`conversations/${BOB.uid}/${C}/updatedAt`]: minutesAgo(2),
      });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'olá', [ALICE, BOB])));
      assert.equal(await read(`messages/${C}/m1/text`), 'oi');
      await assertSucceeds(db(ALICE).ref().update(w14(C, 'm1', 'olá', [ALICE])));
      assert.equal(await read(`conversations/${BOB.uid}/${C}/lastMessage`), 'do Bob');
    });

    it('should keep the hiddenLastMessageId marker of who hid the message (BR-MSG-009)', async () => {
      await seed({
        [`hiddenMessages/${BOB.uid}/${C}/m1`]: true,
        [`conversations/${BOB.uid}/${C}/hiddenLastMessageId`]: 'm1',
      });
      await assertSucceeds(db(ALICE).ref().update(w14(C, 'm1', 'olá', [ALICE, BOB])));
      assert.equal(await read(`conversations/${BOB.uid}/${C}/hiddenLastMessageId`), 'm1');
    });

    it("should reject writing the summary of who left the group", async () => {
      await seed({ [`chatMembers/${G}/${CAROL.uid}/leftAt`]: minutesAgo(5) });
      await assertFails(db(ALICE).ref().update(w14(G, 'm1', 'olá', [ALICE, BOB, CAROL])));
      await assertSucceeds(db(ALICE).ref().update(w14(G, 'm1', 'olá', [ALICE, BOB])));
    });
  });

  describe('abusos', () => {
    for (const chat of [C, G]) {
      const label = chat === C ? '1:1' : 'grupo';

      it(`should deny editing with 16 minutes (${label})`, async () => {
        await assertFails(db(ALICE).ref().update(w14(chat, 'm16', 'tarde')));
      });

      it(`should deny Bob editing Alice's message and Bob's own preview trick (${label})`, async () => {
        await assertFails(db(BOB).ref().update(w14(chat, 'm1', 'falso')));
        await assertFails(db(BOB).ref().update(w14(chat, 'm1', 'falso', [BOB])));
      });

      it(`should deny editing an image caption or a system message (${label}, BR-MSG-007)`, async () => {
        await assertFails(db(ALICE).ref().update(w14(chat, 'img', 'outra legenda')));
        if (chat === G) {
          await assertFails(db(ALICE).ref().update(w14(chat, 'sys', 'texto')));
        }
      });
    }

    it('should deny Eve editing', async () => {
      await assertFails(db(EVE).ref().update(w14(C, 'm1', 'falso')));
      await assertFails(db(EVE).ref().update(w14(G, 'm1', 'falso')));
    });

    it('should deny an edit without editedAt or with editedAt from the client', async () => {
      await assertFails(db(ALICE).ref(`messages/${C}/m1/text`).set('sem editedAt'));
      await assertFails(
        db(ALICE).ref().update({ [`messages/${C}/m1/text`]: 'x', [`messages/${C}/m1/editedAt`]: Date.now() }),
      );
    });

    it('should deny editedAt on creation', async () => {
      await assertFails(
        db(ALICE).ref(`messages/${C}/novo`).set({ senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: NOW, editedAt: NOW }),
      );
    });

    it('should deny an edit that changes senderUid, createdAt or type', async () => {
      await assertFails(db(ALICE).ref().update({ ...w14(C, 'm1', 'x'), [`messages/${C}/m1/senderUid`]: BOB.uid }));
      await assertFails(db(ALICE).ref().update({ ...w14(C, 'm1', 'x'), [`messages/${C}/m1/createdAt`]: NOW }));
      await assertFails(db(ALICE).ref().update({ ...w14(C, 'm1', 'x'), [`messages/${C}/m1/createdAt`]: minutesAgo(2) }));
      await assertFails(db(ALICE).ref().update({ ...w14(C, 'm14', 'x'), [`messages/${C}/m14/createdAt`]: minutesAgo(1) }));
      await assertFails(db(ALICE).ref().update({ ...w14(C, 'm1', 'x'), [`messages/${C}/m1/type`]: 'image' }));
    });

    it('should deny an edit that adds image, event, targetUid, name or deletedAt', async () => {
      const extras: Record<string, unknown> = {
        image: { thumbnail: THUMB, width: 1, height: 1 },
        event: 'memberAdded',
        targetUid: BOB.uid,
        name: 'Nome',
        deletedAt: NOW,
      };
      for (const [field, value] of Object.entries(extras)) {
        await assertFails(db(ALICE).ref().update({ ...w14(C, 'm1', 'x'), [`messages/${C}/m1/${field}`]: value }));
      }
    });

    it('should deny an empty text or one with 1.001 characters', async () => {
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', '')));
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'a'.repeat(1001))));
    });

    it('should deny deleting the message or its text through an edit', async () => {
      await assertFails(db(ALICE).ref(`messages/${C}/m1`).set(null));
      await assertFails(db(ALICE).ref().update({ [`messages/${C}/m1/text`]: null, [`messages/${C}/m1/editedAt`]: NOW }));
    });

    it('should deny editing an already deleted message (deletedAt)', async () => {
      await seed({ [`messages/${C}/m14/deletedAt`]: minutesAgo(1) });
      await assertFails(db(ALICE).ref().update(w14(C, 'm14', 'de volta')));
    });
  });

  describe('somente leitura e conta excluída («CAN_SEND», Q-MSG-11 = A)', () => {
    it('should deny editing after Alice blocks Bob and after Bob blocks Alice', async () => {
      await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'x')));
      await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: null, [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'x')));
    });

    it('should deny editing after the contact was removed (W8)', async () => {
      await seed({ [`contacts/${ALICE.uid}/${BOB.uid}`]: null, [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'x')));
    });

    it('should deny editing when the other account has the marker', async () => {
      await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'x')));
    });

    it('should deny an ex-member editing in the group', async () => {
      await seed({ [`chatMembers/${G}/${ALICE.uid}/leftAt`]: seededAt });
      await assertFails(db(ALICE).ref().update(w14(G, 'm1', 'x')));
    });

    it('should deny an account with the marker editing (1:1 and group, BR-MSG-006)', async () => {
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w14(C, 'm1', 'x')));
      await assertFails(db(ALICE).ref().update(w14(G, 'm1', 'x')));
    });
  });

  describe('regressão: envio novo depois da mudança', () => {
    it('should still accept W11 with the counter + 1 and deny a new message without the + 1', async () => {
      const newMessage = (unreadCount: unknown) => ({
        [`messages/${C}/n1`]: { senderUid: ALICE.uid, type: 'text', text: 'nova', createdAt: NOW },
        [`conversations/${ALICE.uid}/${C}/lastMessageId`]: 'n1',
        [`conversations/${ALICE.uid}/${C}/lastMessage`]: 'nova',
        [`conversations/${ALICE.uid}/${C}/updatedAt`]: NOW,
        [`conversations/${ALICE.uid}/${C}/unreadCount`]: 0,
        [`conversations/${BOB.uid}/${C}/lastMessageId`]: 'n1',
        [`conversations/${BOB.uid}/${C}/lastMessage`]: 'nova',
        [`conversations/${BOB.uid}/${C}/updatedAt`]: NOW,
        [`conversations/${BOB.uid}/${C}/unreadCount`]: unreadCount,
      });
      await assertFails(db(ALICE).ref().update(newMessage(3)));
      await assertSucceeds(db(ALICE).ref().update(newMessage(INC)));
      assert.equal(await read(`conversations/${BOB.uid}/${C}/unreadCount`), 4);
    });

    it('should still accept W12 in the group with the counters + 1', async () => {
      const changes: Record<string, unknown> = {
        [`messages/${G}/n1`]: { senderUid: BOB.uid, type: 'text', text: 'nova', createdAt: NOW },
      };
      for (const owner of [ALICE, BOB, CAROL]) {
        Object.assign(changes, {
          [`conversations/${owner.uid}/${G}/lastMessageId`]: 'n1',
          [`conversations/${owner.uid}/${G}/lastMessage`]: 'nova',
          [`conversations/${owner.uid}/${G}/lastSenderUid`]: BOB.uid,
          [`conversations/${owner.uid}/${G}/updatedAt`]: NOW,
          [`conversations/${owner.uid}/${G}/unreadCount`]: owner === BOB ? 0 : INC,
        });
      }
      await assertSucceeds(db(BOB).ref().update(changes));
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/unreadCount`), 6);
    });

    it('should still deny overwriting an existing message with a new createdAt', async () => {
      await assertFails(
        db(ALICE).ref(`messages/${C}/m1`).set({ senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: NOW }),
      );
    });
  });
});
