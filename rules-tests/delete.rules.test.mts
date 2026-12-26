// STEP-MSG-03 (W15, V7): apagar para todos, 1:1 e grupo (rules-tests.md §7.2, rules-design §21–§22).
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

const NAMESPACE = 'demo-teams-delete';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
const DAVE = { uid: 'dave', email: 'dave@example.com', name: 'Dave' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
type TestUser = typeof ALICE;

/** Chat 1:1 de Alice e Bob e o grupo G (Alice admin, Bob e Carol ativos, Dave saiu). */
const C = 'alice_bob';
const G = 'G0123456789abcdefghi';
const THUMB = 'data:image/jpeg;base64,' + 'A'.repeat(200);
const FULL = 'data:image/jpeg;base64,' + 'A'.repeat(2000);
const DIRECT_OWNERS = [ALICE, BOB];
const GROUP_OWNERS = [ALICE, BOB, CAROL];

let env: RulesTestEnvironment;
/** Hora local da semeadura: as mensagens têm 1, 59 e 61 min em relação a ela. */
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

/** Resumo apontando para `lastMessageId` (m1 de texto com 1 min, ou img com 3 min). */
const summary = (unreadCount: number, lastMessageId: string, extra: Record<string, unknown> = {}) => ({
  lastMessageId,
  lastMessage: lastMessageId === 'img' ? 'praia' : 'oi',
  lastMessageType: lastMessageId === 'img' ? 'image' : 'text',
  lastSenderUid: ALICE.uid,
  updatedAt: lastMessageId === 'img' ? minutesAgo(3) : minutesAgo(1),
  unreadCount,
  ...extra,
});

const profile = (user: TestUser) => ({ name: user.name, email: user.email, createdAt: 1 });

/**
 * Em cada chat, mensagens de Alice com 1 min (m1, a última), 59 min (m59) e
 * 61 min (m61), uma de Bob, uma imagem com legenda e anexo; no grupo também
 * uma mensagem de sistema e Dave, que saiu.
 */
async function seedChats(lastMessageId = 'm1') {
  seededAt = Date.now();
  const chatMessages = (chat: string) => ({
    [`messages/${chat}/m1`]: textMessage(ALICE, 'oi', 1),
    [`messages/${chat}/m59`]: textMessage(ALICE, 'quase', 59),
    [`messages/${chat}/m61`]: textMessage(ALICE, 'velha', 61),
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
    ...Object.fromEntries([ALICE, BOB, CAROL, DAVE, EVE].map(user => [`users/${user.uid}`, profile(user)])),
    [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    [`contacts/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    ...chatMessages(C),
    [`conversations/${ALICE.uid}/${C}`]: summary(0, lastMessageId, { name: BOB.name, email: BOB.email }),
    [`conversations/${BOB.uid}/${C}`]: summary(3, lastMessageId, { name: ALICE.name, email: ALICE.email }),
    [`chats/${G}`]: { name: 'Projeto', createdAt: 1, createdBy: ALICE.uid },
    [`chatMembers/${G}/${ALICE.uid}`]: { role: 'admin', joinedAt: 1, name: ALICE.name },
    [`chatMembers/${G}/${BOB.uid}`]: { role: 'member', joinedAt: 1, name: BOB.name },
    [`chatMembers/${G}/${CAROL.uid}`]: { role: 'member', joinedAt: 1, name: CAROL.name },
    [`chatMembers/${G}/${DAVE.uid}`]: { role: 'member', joinedAt: 1, leftAt: minutesAgo(0.5), name: DAVE.name },
    ...chatMessages(G),
    [`messages/${G}/sys`]: { senderUid: ALICE.uid, type: 'system', event: 'memberAdded', targetUid: CAROL.uid, createdAt: minutesAgo(4) },
    [`conversations/${ALICE.uid}/${G}`]: summary(0, lastMessageId, { name: 'Projeto' }),
    [`conversations/${BOB.uid}/${G}`]: summary(2, lastMessageId, { name: 'Projeto' }),
    [`conversations/${CAROL.uid}/${G}`]: summary(5, lastMessageId, { name: 'Projeto' }),
  });
}

/**
 * W15 exatamente como o app grava: o nó inteiro da mensagem (sem o conteúdo),
 * o anexo apagado se é imagem e, se é a última, a prévia `deleted` (2 campos)
 * dos resumos de `summaryOwners`.
 */
async function w15(
  chat: string,
  messageId: string,
  summaryOwners: readonly TestUser[] = [],
  { keepAttachment = false }: { keepAttachment?: boolean } = {},
) {
  const original = (await read(`messages/${chat}/${messageId}`)) as Record<string, unknown>;
  const changes: Record<string, unknown> = {
    [`messages/${chat}/${messageId}`]: {
      senderUid: original.senderUid,
      type: original.type,
      createdAt: original.createdAt,
      deletedAt: NOW,
    },
  };
  if (original.type === 'image' && !keepAttachment) {
    changes[`attachments/${chat}/${messageId}`] = null;
  }
  for (const owner of summaryOwners) {
    changes[`conversations/${owner.uid}/${chat}/lastMessage`] = '';
    changes[`conversations/${owner.uid}/${chat}/lastMessageType`] = 'deleted';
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
  await seedChats();
});

describe('apagar para todos (W15, STEP-MSG-03)', () => {
  describe('o autor dentro do prazo', () => {
    for (const [chat, owners, label] of [
      [C, DIRECT_OWNERS, '1:1'],
      [G, GROUP_OWNERS, 'grupo'],
    ] as const) {
      it(`should delete the last text keeping only senderUid, type, createdAt and deletedAt (${label})`, async () => {
        await assertSucceeds(db(ALICE).ref().update(await w15(chat, 'm1', owners)));
        const stored = (await read(`messages/${chat}/m1`)) as Record<string, unknown>;
        assert.deepEqual(Object.keys(stored).sort(), ['createdAt', 'deletedAt', 'senderUid', 'type']);
        assert.equal(stored.createdAt, minutesAgo(1));
      });

      it(`should turn every active preview into 'deleted' keeping counter, date and id (${label}, BR-MSG-014)`, async () => {
        const before = (await read(`conversations/${BOB.uid}/${chat}`)) as Record<string, unknown>;
        await assertSucceeds(db(ALICE).ref().update(await w15(chat, 'm1', owners)));
        const after = (await read(`conversations/${BOB.uid}/${chat}`)) as Record<string, unknown>;
        assert.equal(after.lastMessageType, 'deleted');
        assert.equal(after.lastMessage, '');
        assert.equal(after.unreadCount, before.unreadCount);
        assert.equal(after.updatedAt, before.updatedAt);
        assert.equal(after.lastMessageId, 'm1');
      });

      it(`should delete an image together with its attachment (${label}, V7, BR-ATT-004)`, async () => {
        await assertSucceeds(db(ALICE).ref().update(await w15(chat, 'img')));
        assert.equal(await read(`attachments/${chat}/img`), null);
        assert.equal(await read(`messages/${chat}/img/image`), null);
      });
    }

    it('should accept the deletion written by field paths (text = null, deletedAt = TS)', async () => {
      await assertSucceeds(
        db(ALICE).ref().update({ [`messages/${C}/m59/text`]: null, [`messages/${C}/m59/deletedAt`]: NOW }),
      );
    });

    it('should accept 59 minutes', async () => {
      await assertSucceeds(db(ALICE).ref().update(await w15(C, 'm59')));
    });

    it('should accept deleting the last image in the group with every preview', async () => {
      await seedChats('img');
      await assertSucceeds(db(ALICE).ref().update(await w15(G, 'img', GROUP_OWNERS)));
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/lastMessageType`), 'deleted');
    });

    it("should keep the hiddenLastMessageId marker of who hid the message (BR-MSG-009)", async () => {
      await seed({
        [`hiddenMessages/${BOB.uid}/${C}/m1`]: true,
        [`conversations/${BOB.uid}/${C}/hiddenLastMessageId`]: 'm1',
      });
      await assertSucceeds(db(ALICE).ref().update(await w15(C, 'm1', DIRECT_OWNERS)));
      assert.equal(await read(`conversations/${BOB.uid}/${C}/hiddenLastMessageId`), 'm1');
    });

    it('should let a group member read the deleted message and the missing attachment', async () => {
      await assertSucceeds(db(ALICE).ref().update(await w15(G, 'img')));
      const deleted = await assertSucceeds(db(CAROL).ref(`messages/${G}/img`).get());
      assert.equal(deleted.child('deletedAt').exists(), true);
      const attachment = await assertSucceeds(db(CAROL).ref(`attachments/${G}/img`).get());
      assert.equal(attachment.val(), null);
    });
  });

  describe('prazo, autor e tipo', () => {
    it('should deny 61 minutes', async () => {
      await assertFails(db(ALICE).ref().update(await w15(C, 'm61')));
    });

    it("should deny Bob deleting Alice's message", async () => {
      await assertFails(db(BOB).ref().update(await w15(C, 'm59')));
    });

    it('should deny Eve deleting', async () => {
      await assertFails(db(EVE).ref().update(await w15(C, 'm59')));
    });

    it("should deny Bob and Eve deleting Alice's image together with its attachment", async () => {
      await assertFails(db(BOB).ref().update(await w15(C, 'img')));
      await assertFails(db(EVE).ref().update(await w15(C, 'img')));
      await assertFails(db(BOB).ref().update(await w15(G, 'img')));
      assert.equal(await read(`attachments/${C}/img`), FULL);
    });

    it('should deny deleting a system message, even by its author (BR-MSG-007)', async () => {
      await assertFails(db(ALICE).ref().update(await w15(G, 'sys')));
    });
  });

  describe('anexo junto com a mensagem (BR-ATT-004)', () => {
    it('should deny deleting an image while keeping its attachment', async () => {
      await assertFails(db(ALICE).ref().update(await w15(C, 'img', [], { keepAttachment: true })));
    });

    it('should deny deleting only the attachment (update and remove)', async () => {
      await assertFails(db(ALICE).ref().update({ [`attachments/${C}/img`]: null }));
      await assertFails(db(ALICE).ref(`attachments/${C}/img`).remove());
    });

    it('should deny deleting the attachment of another message with a text deletion', async () => {
      await assertFails(
        db(ALICE).ref().update({ ...(await w15(C, 'm59')), [`attachments/${C}/img`]: null }),
      );
    });
  });

  describe('forma da apagada', () => {
    it('should deny deletedAt while keeping the text', async () => {
      await assertFails(db(ALICE).ref().update({ [`messages/${C}/m59/deletedAt`]: NOW }));
    });

    it('should deny deletedAt from the client clock', async () => {
      await assertFails(
        db(ALICE).ref().update({
          [`messages/${C}/m59`]: { senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(59), deletedAt: Date.now() - 1000 },
        }),
      );
    });

    it('should deny deletedAt together with editedAt', async () => {
      await assertFails(
        db(ALICE).ref().update({
          [`messages/${C}/m59`]: { senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(59), deletedAt: NOW, editedAt: NOW },
        }),
      );
    });

    it('should deny creating a message already deleted', async () => {
      await assertFails(
        db(ALICE).ref().update({
          [`messages/${C}/novo`]: { senderUid: ALICE.uid, type: 'text', createdAt: NOW, deletedAt: NOW },
        }),
      );
    });

    it('should deny deleting while changing createdAt, senderUid or type', async () => {
      const deletedWith = (changes: Record<string, unknown>) => ({
        [`messages/${C}/m59`]: { senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(59), deletedAt: NOW, ...changes },
      });
      await assertFails(db(ALICE).ref().update(deletedWith({ createdAt: NOW })));
      await assertFails(db(ALICE).ref().update(deletedWith({ senderUid: BOB.uid })));
      await assertFails(db(ALICE).ref().update(deletedWith({ type: 'image' })));
    });

    it('should deny deleting while adding image, event, targetUid or name', async () => {
      const deletedWith = (changes: Record<string, unknown>) => ({
        [`messages/${C}/m59`]: { senderUid: ALICE.uid, type: 'text', createdAt: minutesAgo(59), deletedAt: NOW, ...changes },
      });
      await assertFails(db(ALICE).ref().update(deletedWith({ image: { thumbnail: THUMB, width: 1, height: 1 } })));
      await assertFails(db(ALICE).ref().update(deletedWith({ event: 'memberAdded' })));
      await assertFails(db(ALICE).ref().update(deletedWith({ targetUid: BOB.uid })));
      await assertFails(db(ALICE).ref().update(deletedWith({ name: 'x' })));
    });
  });

  describe('depois de apagada', () => {
    beforeEach(async () => {
      await assertSucceeds(db(ALICE).ref().update(await w15(C, 'm1', DIRECT_OWNERS)));
    });

    it('should deny editing it', async () => {
      await assertFails(
        db(ALICE).ref().update({ [`messages/${C}/m1/text`]: 'volta', [`messages/${C}/m1/editedAt`]: NOW }),
      );
    });

    it('should deny deleting it again', async () => {
      await assertFails(db(ALICE).ref().update({ [`messages/${C}/m1/deletedAt`]: NOW }));
    });

    it('should deny bringing the text back', async () => {
      await assertFails(
        db(ALICE).ref().update({
          [`messages/${C}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'volta', createdAt: minutesAgo(1) },
        }),
      );
    });

    it('should deny removing the message node', async () => {
      await assertFails(db(ALICE).ref(`messages/${C}/m1`).remove());
    });
  });

  describe('somente leitura e conta excluída («CAN_SEND», BR-MSG-013, BR-MSG-006)', () => {
    it('should deny deleting after Bob blocks Alice', async () => {
      await seed({ [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(await w15(C, 'm59')));
    });

    it('should deny deleting after Alice blocks Bob', async () => {
      await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(await w15(C, 'm59')));
    });

    it('should deny deleting after the contact was removed (W8)', async () => {
      await seed({ [`contacts/${BOB.uid}/${ALICE.uid}`]: null, [`contacts/${ALICE.uid}/${BOB.uid}`]: null });
      await assertFails(db(ALICE).ref().update(await w15(C, 'm59')));
    });

    it('should deny an ex-member deleting in the group', async () => {
      await seed({ [`messages/${G}/d1`]: textMessage(DAVE, 'oi', 1) });
      await assertFails(db(DAVE).ref().update(await w15(G, 'd1')));
    });

    it('should deny an account with the deletedUsers marker', async () => {
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(await w15(C, 'm59')));
      await assertFails(db(ALICE).ref().update(await w15(G, 'm59')));
    });
  });

  describe('prévias («PREVIEW_OK», «NO_STALE_PREVIEW»)', () => {
    it('should deny a deleted preview without deleting the message', async () => {
      await assertFails(
        db(ALICE).ref().update({
          [`conversations/${BOB.uid}/${C}/lastMessage`]: '',
          [`conversations/${BOB.uid}/${C}/lastMessageType`]: 'deleted',
        }),
      );
    });

    it("should deny a deleted preview with lastMessage different from ''", async () => {
      await assertFails(
        db(ALICE).ref().update({
          ...(await w15(C, 'm1', [ALICE])),
          [`conversations/${BOB.uid}/${C}/lastMessageType`]: 'deleted',
          [`conversations/${BOB.uid}/${C}/lastMessage`]: 'oi',
        }),
      );
    });

    it("should deny the deletion with Bob's counter + 1", async () => {
      await assertFails(
        db(ALICE).ref().update({ ...(await w15(C, 'm1', DIRECT_OWNERS)), [`conversations/${BOB.uid}/${C}/unreadCount`]: 4 }),
      );
    });

    it('should deny deleting the last message without my preview (1:1)', async () => {
      await assertFails(db(ALICE).ref().update(await w15(C, 'm1', [BOB])));
    });

    it("should deny deleting the last message without the other's preview (1:1)", async () => {
      await assertFails(db(ALICE).ref().update(await w15(C, 'm1', [ALICE])));
    });

    it('should deny deleting the last message in the group without my preview', async () => {
      await assertFails(db(ALICE).ref().update(await w15(G, 'm1', [BOB, CAROL])));
    });

    it('should accept the group deletion with my preview and only part of the others', async () => {
      await assertSucceeds(db(ALICE).ref().update(await w15(G, 'm1', [ALICE, BOB])));
    });

    it('should deny rewriting a preview that points to another message (race)', async () => {
      await assertFails(db(ALICE).ref().update(await w15(C, 'm59', DIRECT_OWNERS)));
    });
  });

  describe('regressão', () => {
    it('should still accept W14 (edit) with the preview', async () => {
      await assertSucceeds(
        db(ALICE).ref().update({
          [`messages/${C}/m1/text`]: 'novo',
          [`messages/${C}/m1/editedAt`]: NOW,
          [`conversations/${ALICE.uid}/${C}/lastMessage`]: 'novo',
          [`conversations/${BOB.uid}/${C}/lastMessage`]: 'novo',
        }),
      );
    });

    it('should still accept W11 with the counter + 1', async () => {
      await assertSucceeds(
        db(ALICE).ref().update({
          [`messages/${C}/n1`]: { senderUid: ALICE.uid, type: 'text', text: 'nova', createdAt: NOW },
          [`conversations/${ALICE.uid}/${C}/lastMessageId`]: 'n1',
          [`conversations/${ALICE.uid}/${C}/lastMessage`]: 'nova',
          [`conversations/${ALICE.uid}/${C}/updatedAt`]: NOW,
          [`conversations/${ALICE.uid}/${C}/unreadCount`]: 0,
          [`conversations/${BOB.uid}/${C}/lastMessageId`]: 'n1',
          [`conversations/${BOB.uid}/${C}/lastMessage`]: 'nova',
          [`conversations/${BOB.uid}/${C}/updatedAt`]: NOW,
          [`conversations/${BOB.uid}/${C}/unreadCount`]: INC,
        }),
      );
    });

    it('should still accept W16 (hide for me) of a deleted message', async () => {
      await assertSucceeds(db(ALICE).ref().update(await w15(C, 'm1', DIRECT_OWNERS)));
      await assertSucceeds(
        db(BOB).ref().update({
          [`hiddenMessages/${BOB.uid}/${C}/m1`]: true,
          [`conversations/${BOB.uid}/${C}/hiddenLastMessageId`]: 'm1',
        }),
      );
    });

    it('should still deny creating a new image without its attachment', async () => {
      await assertFails(
        db(ALICE).ref(`messages/${C}/n2`).set({
          senderUid: ALICE.uid,
          type: 'image',
          text: '',
          image: { thumbnail: THUMB, width: 10, height: 10 },
          createdAt: NOW,
        }),
      );
    });
  });
});
