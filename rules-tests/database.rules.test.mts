// Testes das Security Rules do Realtime Database.
// Rodam SOMENTE no Firebase Emulator (projeto "demo-*", que nunca toca produção):
//   npm run test:rules
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';

const NOW = { '.sv': 'timestamp' };

const ALICE = { uid: 'alice', email: 'alice@example.com', name: 'Alice' };
const BOB = { uid: 'bob', email: 'bob@example.com', name: 'Bob' };
const EVE = { uid: 'eve', email: 'eve@example.com', name: 'Eve' };
type TestUser = typeof ALICE;

const emailKey = (email: string) => email.toLowerCase().replace(/\./g, ',');
const chatId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

let env: RulesTestEnvironment;

const as = (user: TestUser): RulesTestContext =>
  env.authenticatedContext(user.uid, { email: user.email });
const db = (user: TestUser) => as(user).database();
const anonDb = () => env.unauthenticatedContext().database();

/** Dados iniciais gravados sem regras (simula estado já existente). */
async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.database().ref().update(data);
  });
}

const profile = (user: TestUser) => ({
  name: user.name,
  email: user.email,
  createdAt: 1,
});

async function seedUsers() {
  await seed({
    [`users/${ALICE.uid}`]: profile(ALICE),
    [`users/${BOB.uid}`]: profile(BOB),
    [`users/${EVE.uid}`]: profile(EVE),
    [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid,
    [`userEmails/${emailKey(BOB.email)}`]: BOB.uid,
    [`userEmails/${emailKey(EVE.email)}`]: EVE.uid,
  });
}

/** Alice e Bob já são contatos. */
async function seedContacts() {
  await seed({
    [`contacts/${ALICE.uid}/${BOB.uid}`]: {
      name: BOB.name,
      email: BOB.email,
      createdAt: 1,
    },
    [`contacts/${BOB.uid}/${ALICE.uid}`]: {
      name: ALICE.name,
      email: ALICE.email,
      createdAt: 1,
    },
  });
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Pedidos (STEP-REQ-01 / DM-7): conjuntos de escrita exatamente como o app grava
 * (docs/data-model/write-sets.md). `contactRequests/{to}/{from}` e
 * `sentRequests/{from}/{to}` são um par: criados e apagados juntos.
 */
const w3 = (from: TestUser, to: TestUser): Record<string, unknown> => ({
  [`contactRequests/${to.uid}/${from.uid}`]: { name: from.name, email: from.email, createdAt: NOW },
  [`sentRequests/${from.uid}/${to.uid}`]: { email: to.email, createdAt: NOW },
});
/** W4 (cancelar, pelo remetente) e W5 (recusar, pelo destinatário): o mesmo par apagado. */
const dropRequest = (from: TestUser, to: TestUser): Record<string, null> => ({
  [`contactRequests/${to.uid}/${from.uid}`]: null,
  [`sentRequests/${from.uid}/${to.uid}`]: null,
});
/** W6 (aceitar, pelo destinatário `to`). */
const w6 = (from: TestUser, to: TestUser): Record<string, unknown> => ({
  [`contacts/${to.uid}/${from.uid}`]: { name: from.name, email: from.email, createdAt: NOW },
  [`contacts/${from.uid}/${to.uid}`]: { name: to.name, email: to.email, createdAt: NOW },
  ...dropRequest(from, to),
});
/** Pedido pendente já gravado (par completo), com `createdAt` fixo. */
const seedRequest = (from: TestUser, to: TestUser, createdAt = 1) =>
  seed({
    [`contactRequests/${to.uid}/${from.uid}`]: { name: from.name, email: from.email, createdAt },
    [`sentRequests/${from.uid}/${to.uid}`]: { email: to.email, createdAt },
  });

/**
 * W11 (envio 1:1), exatamente como o app grava: mensagem + prévia nos dois
 * resumos (campos separados) + INC no contador do outro + nome/e-mail.
 * `first` grava também o próprio unreadCount = 0 (primeira mensagem).
 */
const INC = { '.sv': { increment: 1 } };
function w11(
  sender: TestUser,
  other: TestUser,
  messageId: string,
  text = 'Oi!',
  first = true,
): Record<string, unknown> {
  const c = chatId(sender.uid, other.uid);
  const preview = (owner: TestUser) => ({
    [`conversations/${owner.uid}/${c}/lastMessageId`]: messageId,
    [`conversations/${owner.uid}/${c}/lastMessage`]: text,
    [`conversations/${owner.uid}/${c}/lastMessageType`]: 'text',
    [`conversations/${owner.uid}/${c}/lastSenderUid`]: sender.uid,
    [`conversations/${owner.uid}/${c}/updatedAt`]: NOW,
  });
  return {
    [`messages/${c}/${messageId}`]: { senderUid: sender.uid, type: 'text', text, createdAt: NOW },
    ...preview(sender),
    ...preview(other),
    [`conversations/${other.uid}/${c}/unreadCount`]: INC,
    [`conversations/${other.uid}/${c}/name`]: sender.name,
    [`conversations/${other.uid}/${c}/email`]: sender.email,
    [`conversations/${sender.uid}/${c}/name`]: other.name,
    [`conversations/${sender.uid}/${c}/email`]: other.email,
    ...(first ? { [`conversations/${sender.uid}/${c}/unreadCount`]: 0 } : {}),
  };
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-teams',
    database: {
      rules: readFileSync(
        new URL('../database.rules.json', import.meta.url),
        'utf8',
      ),
    },
  });
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearDatabase();
});

describe('acesso anônimo', () => {
  it('should deny reading any path without authentication', async () => {
    await seedUsers();
    await assertFails(anonDb().ref().get());
    await assertFails(anonDb().ref(`users/${ALICE.uid}`).get());
    await assertFails(
      anonDb()
        .ref(`userEmails/${emailKey(ALICE.email)}`)
        .get(),
    );
  });

  it('should deny writing without authentication', async () => {
    await assertFails(
      anonDb()
        .ref('users/x')
        .set({ name: 'x', email: 'x@x.com', createdAt: NOW }),
    );
  });
});

describe('cadastro (users + userEmails)', () => {
  it('should allow a user to create their own profile and email index atomically', async () => {
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: {
            name: ALICE.name,
            email: ALICE.email,
            createdAt: NOW,
          },
          [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid,
        }),
    );
  });

  it('should reject a profile whose email differs from the auth token', async () => {
    await assertFails(
      db(ALICE)
        .ref(`users/${ALICE.uid}`)
        .set({ name: 'Alice', email: 'other@example.com', createdAt: NOW }),
    );
  });

  it('should reject writing another user profile', async () => {
    await assertFails(db(EVE).ref(`users/${ALICE.uid}`).set(profile(EVE)));
  });

  it('should reject claiming someone else email in the index', async () => {
    await assertFails(
      db(EVE)
        .ref(`userEmails/${emailKey(ALICE.email)}`)
        .set(EVE.uid),
    );
  });

  it('should reject unknown fields in the profile', async () => {
    await assertFails(
      db(ALICE)
        .ref(`users/${ALICE.uid}`)
        .set({ ...profile(ALICE), isAdmin: true }),
    );
  });

  it('should hide profiles from other users', async () => {
    await seedUsers();
    await assertSucceeds(db(ALICE).ref(`users/${ALICE.uid}`).get());
    await assertFails(db(EVE).ref(`users/${ALICE.uid}`).get());
    await assertFails(db(EVE).ref('users').get());
  });

  it('should allow looking up one email but not listing all emails', async () => {
    await seedUsers();
    await assertSucceeds(
      db(ALICE)
        .ref(`userEmails/${emailKey(BOB.email)}`)
        .get(),
    );
    await assertFails(db(ALICE).ref('userEmails').get());
  });
});

describe('completar cadastro (W1 sem publicProfiles, STEP-SEC-02)', () => {
  // Exatamente o que o app grava: um único update na raiz.
  const w1 = (
    user: TestUser,
    overrides: { name?: unknown; email?: unknown; createdAt?: unknown } = {},
    indexUid: string = user.uid,
    key: string = emailKey(user.email),
  ) => ({
    [`users/${user.uid}`]: {
      name: user.name,
      email: user.email,
      createdAt: NOW,
      ...overrides,
    },
    [`userEmails/${key}`]: indexUid,
  });

  it('should allow completing the profile with profile and index in one update', async () => {
    await assertSucceeds(db(ALICE).ref().update(w1(ALICE)));
    const snap = await db(ALICE).ref(`users/${ALICE.uid}`).get();
    assert.equal(snap.child('name').val(), ALICE.name);
  });

  it('should allow completing when the own index already exists (signup failed after the index)', async () => {
    await seed({ [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid });
    await assertSucceeds(db(ALICE).ref().update(w1(ALICE)));
  });

  it('should allow replacing an invalid old profile (BR-SEC-004)', async () => {
    await seed({ [`users/${ALICE.uid}`]: { name: ' ', email: ALICE.email } });
    await assertSucceeds(db(ALICE).ref().update(w1(ALICE)));
  });

  it('should reject the profile without the index, and the index without the profile', async () => {
    await assertFails(
      db(ALICE)
        .ref(`users/${ALICE.uid}`)
        .set({ ...profile(ALICE), createdAt: NOW }),
    );
    await assertFails(
      db(ALICE).ref(`userEmails/${emailKey(ALICE.email)}`).set(ALICE.uid),
    );
  });

  it('should reject when the email index is already owned by another uid', async () => {
    await seed({ [`userEmails/${emailKey(ALICE.email)}`]: EVE.uid });
    await assertFails(db(ALICE).ref().update(w1(ALICE)));
    // Nada foi gravado.
    await env.withSecurityRulesDisabled(async ctx => {
      const snap = await ctx.database().ref(`users/${ALICE.uid}`).get();
      assert.equal(snap.exists(), false);
    });
  });

  it('should reject an index pointing to another uid or under another email key', async () => {
    await assertFails(db(ALICE).ref().update(w1(ALICE, {}, EVE.uid)));
    await assertFails(
      db(ALICE).ref().update(w1(ALICE, {}, ALICE.uid, emailKey(EVE.email))),
    );
  });

  it('should reject a profile email different from the auth token', async () => {
    await assertFails(
      db(ALICE).ref().update(w1(ALICE, { email: 'other@example.com' })),
    );
    await assertFails(
      db(ALICE).ref().update(w1(ALICE, { email: ALICE.email.toUpperCase() })),
    );
  });

  it('should reject writing the profile and index of another user', async () => {
    await assertFails(
      db(EVE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: { ...profile(ALICE), createdAt: NOW },
          [`userEmails/${emailKey(EVE.email)}`]: EVE.uid,
        }),
    );
    await assertFails(db(EVE).ref().update(w1(ALICE)));
  });

  it('should reject anonymous users', async () => {
    await assertFails(anonDb().ref().update(w1(ALICE)));
  });

  it('should reject an invalid name (empty, too long, spaces at the ends, not a string)', async () => {
    // Tabs e quebras de linha nas pontas só são barrados pelo Zod (.trim()) no app:
    // o regex das regras não aceita \s nem escapes de controle.
    for (const name of ['', ' ', 'a'.repeat(61), ' Alice', 'Alice ', 42, null]) {
      await assertFails(db(ALICE).ref().update(w1(ALICE, { name })));
    }
    for (const name of ['a'.repeat(60), 'Ana Maria', 'r']) {
      await assertSucceeds(db(ALICE).ref().update(w1(ALICE, { name })));
    }
  });

  it('should reject a client createdAt and missing or extra fields', async () => {
    await assertFails(db(ALICE).ref().update(w1(ALICE, { createdAt: 1 })));
    await assertFails(
      db(ALICE).ref().update(w1(ALICE, { createdAt: Date.now() + 60_000 })),
    );
    await assertFails(db(ALICE).ref().update(w1(ALICE, { createdAt: '1' })));
    await assertFails(
      db(ALICE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email },
          [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid,
        }),
    );
    await assertFails(
      db(ALICE)
        .ref()
        .update({
          ...w1(ALICE),
          [`users/${ALICE.uid}`]: { ...profile(ALICE), createdAt: NOW, isAdmin: true },
        }),
    );
  });

  it('should keep createdAt immutable on later profile updates', async () => {
    await seedUsers();
    await assertSucceeds(
      db(ALICE).ref(`users/${ALICE.uid}`).update({ name: 'Alice B' }),
    );
    await assertFails(
      db(ALICE).ref(`users/${ALICE.uid}`).update({ createdAt: 2 }),
    );
  });
});

describe('pedidos de contato', () => {
  const request = (from: TestUser) => ({
    name: from.name,
    email: from.email,
    createdAt: NOW,
  });

  it('should allow sending a request with your real name and email (W3)', async () => {
    await seedUsers();
    await assertSucceeds(db(ALICE).ref().update(w3(ALICE, BOB)));
  });

  it('should reject a request impersonating another user', async () => {
    await seedUsers();
    await assertFails(
      db(EVE)
        .ref(`contactRequests/${BOB.uid}/${ALICE.uid}`)
        .set(request(ALICE)),
    );
    await assertFails(
      db(EVE)
        .ref(`contactRequests/${BOB.uid}/${EVE.uid}`)
        .set({ ...request(EVE), name: 'Alice' }),
    );
    await assertFails(
      db(EVE)
        .ref(`contactRequests/${BOB.uid}/${EVE.uid}`)
        .set({ ...request(EVE), email: ALICE.email }),
    );
  });

  it('should reject a request to yourself or to a non-existent user', async () => {
    await seedUsers();
    await assertFails(
      db(ALICE)
        .ref(`contactRequests/${ALICE.uid}/${ALICE.uid}`)
        .set(request(ALICE)),
    );
    await assertFails(
      db(ALICE).ref(`contactRequests/ghost/${ALICE.uid}`).set(request(ALICE)),
    );
  });

  it('should only let the recipient read their requests', async () => {
    await seedUsers();
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE) },
    });
    await assertSucceeds(db(BOB).ref(`contactRequests/${BOB.uid}`).get());
    await assertFails(db(EVE).ref(`contactRequests/${BOB.uid}`).get());
    await assertFails(db(ALICE).ref(`contactRequests/${BOB.uid}`).get());
  });

  it('should let the recipient decline a request, deleting both sides (W5)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(EVE).ref().update(dropRequest(ALICE, BOB)));
    await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
  });
});

describe('aceitar pedido (contacts)', () => {
  const acceptUpdate = () => ({
    [`contacts/${BOB.uid}/${ALICE.uid}`]: {
      name: ALICE.name,
      email: ALICE.email,
      createdAt: NOW,
    },
    [`contacts/${ALICE.uid}/${BOB.uid}`]: {
      name: BOB.name,
      email: BOB.email,
      createdAt: NOW,
    },
    [`contactRequests/${BOB.uid}/${ALICE.uid}`]: null,
    [`sentRequests/${ALICE.uid}/${BOB.uid}`]: null,
  });

  it('should allow the recipient to accept a pending request atomically', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(acceptUpdate()));
  });

  it('should reject accepting when there is no pending request', async () => {
    await seedUsers();
    await assertFails(db(BOB).ref().update(acceptUpdate()));
  });

  it('should reject a third party adding themselves as a contact', async () => {
    await seedUsers();
    await assertFails(
      db(EVE)
        .ref(`contacts/${BOB.uid}/${EVE.uid}`)
        .set({ name: EVE.name, email: EVE.email, createdAt: NOW }),
    );
  });

  it('should reject accepting with a name different from the request', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(
      db(BOB)
        .ref()
        .update({
          ...acceptUpdate(),
          [`contacts/${BOB.uid}/${ALICE.uid}`]: {
            name: 'Outro nome',
            email: ALICE.email,
            createdAt: NOW,
          },
        }),
    );
  });

  it('should only let the owner read their contact list', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(db(ALICE).ref(`contacts/${ALICE.uid}`).get());
    await assertFails(db(EVE).ref(`contacts/${ALICE.uid}`).get());
  });
});

describe('mensagens e conversas', () => {
  const id = chatId(ALICE.uid, BOB.uid);
  const message = (sender: TestUser) => ({
    senderUid: sender.uid,
    type: 'text',
    text: 'Oi!',
    createdAt: NOW,
  });

  it('should allow contacts to send and read messages', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(db(ALICE).ref(`messages/${id}`).push(message(ALICE)));
    await assertSucceeds(
      db(BOB).ref(`messages/${id}`).orderByChild('createdAt').limitToLast(50).get(),
    );
  });

  it('should deny reading or writing a chat you are not part of', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(
      db(EVE).ref(`messages/${id}`).orderByChild('createdAt').limitToLast(50).get(),
    );
    await assertFails(db(EVE).ref(`messages/${id}`).push(message(EVE)));
    await assertFails(db(EVE).ref('messages').get());
  });

  it('should deny messaging a user who is not your contact', async () => {
    await seedUsers();
    const eveChat = chatId(ALICE.uid, EVE.uid);
    await assertFails(
      db(ALICE).ref(`messages/${eveChat}`).push(message(ALICE)),
    );
  });

  it('should reject a message with a spoofed sender', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(db(ALICE).ref(`messages/${id}`).push(message(BOB)));
  });

  it('should reject editing or deleting an existing message', async () => {
    await seedUsers();
    await seedContacts();
    await seed({
      [`messages/${id}/m1`]: { senderUid: BOB.uid, text: 'Oi', createdAt: 1 },
    });
    await assertFails(db(ALICE).ref(`messages/${id}/m1`).set(message(ALICE)));
    await assertFails(db(ALICE).ref(`messages/${id}/m1`).remove());
  });

  it('should reject empty or too long messages', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(
      db(ALICE)
        .ref(`messages/${id}`)
        .push({ ...message(ALICE), text: '' }),
    );
    await assertFails(
      db(ALICE)
        .ref(`messages/${id}`)
        .push({ ...message(ALICE), text: 'x'.repeat(1001) }),
    );
  });

  it('should allow sending a message and updating both summaries atomically (W11)', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
  });

  it('should only let the owner read their conversations', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(db(EVE).ref(`conversations/${ALICE.uid}`).get());
    await assertSucceeds(db(ALICE).ref(`conversations/${ALICE.uid}`).get());
  });
});

// «ALIVE» (DM-1, BR-DEL-003): toda criação/alteração exige que o autor não tenha
// marcador em deletedUsers. Enquanto deletedUsers não existe (até a fase 4), a
// condição é sempre verdadeira: os testes acima cobrem esse caso.
describe('conta excluída («ALIVE»)', () => {
  const id = chatId(ALICE.uid, BOB.uid);
  const markDeleted = (user: TestUser) =>
    seed({ [`deletedUsers/${user.uid}`]: { deletedAt: 1 } });

  it('should reject profile and email index writes from a deleted account', async () => {
    await markDeleted(ALICE);
    // Cada caminho sozinho: se uma das regras perder «ALIVE», o teste falha.
    await assertFails(
      db(ALICE)
        .ref(`users/${ALICE.uid}`)
        .set({ ...profile(ALICE), createdAt: NOW }),
    );
    await assertFails(
      db(ALICE).ref(`userEmails/${emailKey(ALICE.email)}`).set(ALICE.uid),
    );
  });

  it('should allow the same profile and email index writes when there is no marker', async () => {
    // Perfil e índice andam juntos (W1): cada um sozinho é negado; ver "completar cadastro".
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: { ...profile(ALICE), createdAt: NOW },
          [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid,
        }),
    );
  });

  it('should reject the atomic profile and index write (W1) from a deleted account', async () => {
    await markDeleted(ALICE);
    await assertFails(
      db(ALICE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: { ...profile(ALICE), createdAt: NOW },
          [`userEmails/${emailKey(ALICE.email)}`]: ALICE.uid,
        }),
    );
  });

  it('should reject a contact request sent by a deleted account', async () => {
    await seedUsers();
    await markDeleted(ALICE);
    await assertFails(
      db(ALICE)
        .ref(`contactRequests/${BOB.uid}/${ALICE.uid}`)
        .set({ name: ALICE.name, email: ALICE.email, createdAt: NOW }),
    );
    await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
  });

  it('should reject accepting a request from a deleted account', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await markDeleted(BOB);
    await assertFails(db(BOB).ref().update(w6(ALICE, BOB)));
  });

  it('should reject messages and conversation headers from a deleted account', async () => {
    await seedUsers();
    await seedContacts();
    await markDeleted(ALICE);
    await assertFails(
      db(ALICE)
        .ref(`messages/${id}`)
        .push({ senderUid: ALICE.uid, type: 'text', text: 'Oi!', createdAt: NOW }),
    );
    await assertFails(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertFails(
      db(ALICE).ref(`conversations/${ALICE.uid}/${id}/unreadCount`).set(0),
    );
  });

  it('should still let a deleted account remove its own data', async () => {
    await seedUsers();
    await seedContacts();
    await seed({
      [`contactRequests/${ALICE.uid}/${EVE.uid}`]: { ...profile(EVE) },
      [`sentRequests/${EVE.uid}/${ALICE.uid}`]: { email: ALICE.email, createdAt: 1 },
      [`conversations/${ALICE.uid}/${id}`]: {
        lastMessageId: 'm1',
        lastMessage: 'Oi!',
        lastMessageType: 'text',
        lastSenderUid: BOB.uid,
        updatedAt: 1,
        unreadCount: 0,
      },
    });
    await markDeleted(ALICE);
    await assertSucceeds(db(ALICE).ref().update(dropRequest(EVE, ALICE)));
    await assertSucceeds(
      db(ALICE).ref(`conversations/${ALICE.uid}/${id}`).remove(),
    );
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update({
          [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
          [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
        }),
    );
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update({
          [`users/${ALICE.uid}`]: null,
          [`userEmails/${emailKey(ALICE.email)}`]: null,
        }),
    );
  });

  it('should not affect other users when one account is deleted', async () => {
    await seedUsers();
    await seedContacts();
    await markDeleted(EVE);
    await assertSucceeds(
      db(ALICE)
        .ref(`messages/${id}`)
        .push({ senderUid: ALICE.uid, type: 'text', text: 'Oi!', createdAt: NOW }),
    );
  });

  // STEP-DEL-01/02 (rules-design §26 and §27): the marker is readable by
  // signed-in users; only the owner writes it, once, together with the
  // clean-up (W30, rules-tests §11.2).
  it('should deny writing the deletedUsers marker for someone else or without the clean-up', async () => {
    await seedUsers();
    await markDeleted(BOB);
    await assertFails(db(EVE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }));
    await assertFails(db(ALICE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }));
    await assertFails(
      db(ALICE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW, extra: 1 }),
    );
    await assertFails(db(BOB).ref(`deletedUsers/${BOB.uid}`).remove());
  });

  it('should let a signed-in user read one marker but never the list or anonymously', async () => {
    await markDeleted(BOB);
    await assertSucceeds(db(ALICE).ref(`deletedUsers/${ALICE.uid}`).get());
    await assertSucceeds(db(ALICE).ref(`deletedUsers/${BOB.uid}`).get());
    await assertSucceeds(db(BOB).ref(`deletedUsers/${BOB.uid}`).get());
    await assertFails(db(ALICE).ref('deletedUsers').get());
    await assertFails(anonDb().ref(`deletedUsers/${BOB.uid}`).get());
    await assertFails(anonDb().ref('deletedUsers').get());
  });
});

// STEP-SEC-01 / DM-2 (FR-SEC-002, FR-SEC-003, BR-SEC-002, BR-SEC-003).
// Desde o STEP-REQ-01 o envio grava o par contactRequests + sentRequests (W3).
// Expiração e declinedRequests: STEP-REQ-02 (adiado); blocks: STEP-CON-02.
describe('pedidos: pedido cruzado e data do servidor', () => {
  const request = (from: TestUser, createdAt: unknown = NOW) => ({
    name: from.name,
    email: from.email,
    createdAt,
  });
  const send = (from: TestUser, to: TestUser, createdAt: unknown = NOW) =>
    db(from)
      .ref()
      .update({
        ...w3(from, to),
        [`contactRequests/${to.uid}/${from.uid}`]: request(from, createdAt),
      });

  it('should reject a crossed request when the opposite request exists', async () => {
    await seedUsers();
    await seedRequest(BOB, ALICE);
    await assertFails(send(ALICE, BOB));
  });

  it('should write at most one of two simultaneous opposite requests', async () => {
    await seedUsers();
    const results = await Promise.allSettled([send(ALICE, BOB), send(BOB, ALICE)]);
    const written = results.filter(r => r.status === 'fulfilled').length;
    assert.equal(written, 1);
    let stored: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      const [toBob, toAlice] = await Promise.all([
        ctx.database().ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).get(),
        ctx.database().ref(`contactRequests/${ALICE.uid}/${BOB.uid}`).get(),
      ]);
      stored = Number(toBob.exists()) + Number(toAlice.exists());
    });
    assert.equal(stored, 1);
  });

  it('should reject a request between contacts, even with only one side stored', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(send(ALICE, BOB));
    await assertFails(send(BOB, ALICE));
    await seed({ [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
    await assertFails(send(ALICE, BOB));
  });

  it('should reject a request with a client or forged createdAt', async () => {
    await seedUsers();
    await assertFails(send(ALICE, BOB, Date.now() - 60_000));
    await assertFails(send(ALICE, BOB, Date.now() + 60_000));
    await assertFails(send(ALICE, BOB, 'ontem'));
  });

  it('should reject a request with extra fields or to a deleted account', async () => {
    await seedUsers();
    await assertFails(
      db(ALICE)
        .ref()
        .update({
          ...w3(ALICE, BOB),
          [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...request(ALICE), extra: true },
        }),
    );
    await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(send(ALICE, BOB));
  });

  it('should reject anonymous users sending, cancelling or accepting', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(
      anonDb().ref(`contactRequests/${BOB.uid}/${EVE.uid}`).set(request(EVE)),
    );
    await assertFails(anonDb().ref().update(w3(EVE, BOB)));
    await assertFails(anonDb().ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove());
    await assertFails(anonDb().ref().update(dropRequest(ALICE, BOB)));
    await assertFails(anonDb().ref().update(w6(ALICE, BOB)));
    await assertFails(
      anonDb().ref(`contacts/${BOB.uid}/${ALICE.uid}`).set({
        name: ALICE.name,
        email: ALICE.email,
        createdAt: NOW,
      }),
    );
  });

  // Invertido no STEP-REQ-01 (BR-REQ-001/003): no STEP-SEC-01 o remetente podia
  // sobrescrever o próprio pedido pendente; agora só reenvia depois de cancelar.
  it('should reject resending a pending request, but allow it after cancelling (W4)', async () => {
    await seedUsers();
    await assertSucceeds(send(ALICE, BOB));
    await assertFails(send(ALICE, BOB));
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    await assertSucceeds(send(ALICE, BOB));
  });

  it('should reject a third party cancelling a request', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(EVE).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove());
    await assertFails(db(EVE).ref().update(dropRequest(ALICE, BOB)));
  });

  it('should keep legacy requests without sentRequests (client createdAt) acceptable and declinable', async () => {
    await seedUsers();
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE), createdAt: 1_600_000_000_000 },
      [`contactRequests/${BOB.uid}/${EVE.uid}`]: { ...profile(EVE), createdAt: 1_600_000_000_000 },
    });
    await assertSucceeds(db(BOB).ref(`contactRequests/${BOB.uid}/${EVE.uid}`).remove());
    await assertSucceeds(
      db(BOB)
        .ref()
        .update({
          [`contacts/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: NOW },
          [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: NOW },
          [`contactRequests/${BOB.uid}/${ALICE.uid}`]: null,
        }),
    );
  });
});

describe('contatos: aceite atômico, data do servidor e exclusão', () => {
  const side = (owner: TestUser, other: TestUser, createdAt: unknown = NOW) => ({
    [`contacts/${owner.uid}/${other.uid}`]: { name: other.name, email: other.email, createdAt },
  });
  const consume = dropRequest(ALICE, BOB);
  const seedAliceToBob = () => seedRequest(ALICE, BOB);

  it('should reject accepting with a forged createdAt on either side', async () => {
    await seedUsers();
    await seedAliceToBob();
    await assertFails(
      db(BOB).ref().update({ ...side(BOB, ALICE, Date.now() - 60_000), ...side(ALICE, BOB), ...consume }),
    );
    await assertFails(
      db(BOB).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB, 1), ...consume }),
    );
  });

  it('should reject accepting without consuming the request in the same update', async () => {
    await seedUsers();
    await seedAliceToBob();
    await assertFails(db(BOB).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB) }));
  });

  it('should reject creating only one side of the contact', async () => {
    await seedUsers();
    await seedAliceToBob();
    await assertFails(db(BOB).ref().update({ ...side(BOB, ALICE), ...consume }));
    await assertFails(db(BOB).ref().update({ ...side(ALICE, BOB), ...consume }));
  });

  it('should reject the sender accepting their own request', async () => {
    await seedUsers();
    await seedAliceToBob();
    await assertFails(
      db(ALICE).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB), ...consume }),
    );
  });

  it('should reject accepting a request from a deleted account', async () => {
    await seedUsers();
    await seedAliceToBob();
    await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
    await assertFails(
      db(BOB).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB), ...consume }),
    );
  });

  it('should let either side delete the contact (both sides at once)', async () => {
    const both = {
      [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
      [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
    };
    await seedUsers();
    await seedContacts();
    await assertFails(db(EVE).ref().update(both));
    await assertFails(db(EVE).ref(`contacts/${ALICE.uid}/${BOB.uid}`).remove());
    await assertSucceeds(db(ALICE).ref().update(both));
    await seedContacts();
    await assertSucceeds(db(BOB).ref().update(both));
  });

  it('should reject deleting only one side of the contact, by either party', async () => {
    await seedUsers();
    await seedContacts();
    for (const user of [ALICE, BOB]) {
      await assertFails(db(user).ref(`contacts/${ALICE.uid}/${BOB.uid}`).remove());
      await assertFails(db(user).ref(`contacts/${BOB.uid}/${ALICE.uid}`).remove());
    }
  });

  it('should let the owner delete a legacy one-sided contact', async () => {
    await seedUsers();
    await seed({
      [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    });
    await assertFails(db(EVE).ref(`contacts/${ALICE.uid}/${BOB.uid}`).remove());
    await assertSucceeds(db(ALICE).ref(`contacts/${ALICE.uid}/${BOB.uid}`).remove());
  });

  it('should keep existing contacts with an old createdAt readable', async () => {
    await seedUsers();
    await seedContacts();
    const snapshot = await assertSucceeds(db(ALICE).ref(`contacts/${ALICE.uid}`).get());
    assert.equal(snapshot.child(`${BOB.uid}/createdAt`).val(), 1);
  });
});

// STEP-SEC-03 / DM-3: messages/$chatId, ramo 1:1 (FR-SEC-003, FR-HIS-001, FR-DLV).
describe('mensagens 1:1: chave canônica, consulta e formato', () => {
  const id = chatId(ALICE.uid, BOB.uid);
  const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
  const text = (sender: TestUser, extra: Record<string, unknown> = {}) => ({
    senderUid: sender.uid,
    type: 'text',
    text: 'Oi!',
    createdAt: NOW,
    ...extra,
  });
  const page = (user: TestUser, chat: string, limit = 50) =>
    db(user).ref(`messages/${chat}`).orderByChild('createdAt').limitToLast(limit);

  it('should allow the app send: push with type text, own uid and serverTimestamp', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(db(ALICE).ref(`messages/${id}`).push(text(ALICE)));
    await assertSucceeds(db(BOB).ref(`messages/${id}/m1`).set(text(BOB)));
  });

  it('should reject a forged sender, a forged createdAt or an invalid type', async () => {
    await seedUsers();
    await seedContacts();
    const send = (body: Record<string, unknown>) => db(ALICE).ref(`messages/${id}`).push(body);
    await assertFails(send(text(BOB)));
    await assertFails(send(text(ALICE, { createdAt: Date.now() - 60_000 })));
    await assertFails(send(text(ALICE, { createdAt: 1 })));
    await assertFails(send(text(ALICE, { type: 'image' })));
    await assertFails(send(text(ALICE, { type: 'system' })));
    await assertFails(send(text(ALICE, { type: 'TEXT' })));
    const { type: _omit, ...withoutType } = text(ALICE);
    await assertFails(send(withoutType));
    await assertFails(send(text(ALICE, { extra: 1 })));
  });

  it('should reject reversed ids, ids with two underscores, self-chats and group ids', async () => {
    await seedUsers();
    await seedContacts();
    for (const chat of ['bob_alice', 'alice_bob_carol', 'alice__bob', 'alice_alice', '_alice', 'alice_', 'groupid']) {
      await assertFails(db(ALICE).ref(`messages/${chat}/m1`).set(text(ALICE)));
      await assertFails(page(ALICE, chat).get());
      await assertFails(db(ALICE).ref(`messages/${chat}/m1`).get());
    }
    await assertFails(db(BOB).ref('messages/bob_alice/m1').set(text(BOB)));
  });

  it('should allow reading by query with limitToLast up to 100 only', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(page(ALICE, id, 50).get());
    await assertSucceeds(page(ALICE, id, 100).get());
    await assertSucceeds(
      db(ALICE).ref(`messages/${id}`).orderByChild('createdAt').endAt(5, 'm1').limitToLast(50).get(),
    );
    await assertFails(page(ALICE, id, 101).get());
    await assertFails(db(ALICE).ref(`messages/${id}`).orderByChild('createdAt').get());
    await assertFails(db(ALICE).ref(`messages/${id}`).limitToLast(50).get());
    await assertFails(db(ALICE).ref(`messages/${id}`).orderByKey().limitToLast(50).get());
    await assertFails(db(ALICE).ref(`messages/${id}`).get());
    await assertFails(db(ALICE).ref('messages').get());
  });

  it('should allow a participant to read one message by id (retry) and deny others', async () => {
    await seedUsers();
    await seedContacts();
    await seed({ [`messages/${id}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'Oi', createdAt: 1 } });
    await assertSucceeds(db(ALICE).ref(`messages/${id}/m1`).get());
    await assertSucceeds(db(ALICE).ref(`messages/${id}/missing`).get());
    await assertFails(db(EVE).ref(`messages/${id}/m1`).get());
    await assertFails(anonDb().ref(`messages/${id}/m1`).get());
  });

  it('should keep old messages without type readable', async () => {
    await seedUsers();
    await seedContacts();
    await seed({ [`messages/${id}/old`]: { senderUid: BOB.uid, text: 'Antiga', createdAt: 1 } });
    const snapshot = await assertSucceeds(page(ALICE, id).get());
    assert.equal(snapshot.child('old/text').val(), 'Antiga');
  });

  it('should let a former contact read the history but not send (Q7 = A)', async () => {
    await seedUsers();
    await seed({ [`messages/${id}/m1`]: { senderUid: BOB.uid, type: 'text', text: 'Oi', createdAt: 1 } });
    await assertSucceeds(page(ALICE, id).get());
    await assertFails(db(ALICE).ref(`messages/${id}`).push(text(ALICE)));
  });

  it('should reject sending when the contact exists on one side only', async () => {
    await seedUsers();
    await seed({
      [`contacts/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
    });
    await assertFails(db(ALICE).ref(`messages/${id}`).push(text(ALICE)));
  });

  it('should reject sending to a deleted account and anonymous sends', async () => {
    await seedUsers();
    await seedContacts();
    await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(db(ALICE).ref(`messages/${id}`).push(text(ALICE)));
    await assertFails(anonDb().ref(`messages/${id}`).push(text(ALICE)));
  });

  it('should keep carol out of the alice and bob chat', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(db(CAROL).ref(`messages/${id}`).push(text(CAROL)));
    await assertFails(page(CAROL, id).get());
  });
});

// STEP-GRP-02 / DM-4: conversations/{uid}/{chatId} (FR-SEC-001, BR-SEC-001/003,
// FR-UNR-001/004, W11, W17). Só o ramo 1:1; ids de grupo negados até a fase 3.
describe('resumos de conversa chaveados por chatId', () => {
  const id = chatId(ALICE.uid, BOB.uid);
  const bobSummary = `conversations/${BOB.uid}/${id}`;
  const aliceSummary = `conversations/${ALICE.uid}/${id}`;

  async function raw(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  async function ready() {
    await seedUsers();
    await seedContacts();
  }

  it('should allow the app send and add exactly 1 to the other unreadCount', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    assert.equal(await raw(`${bobSummary}/unreadCount`), 1);
    assert.equal(await raw(`${aliceSummary}/unreadCount`), 0);
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'Tudo bem?', false)));
    assert.equal(await raw(`${bobSummary}/unreadCount`), 2);
    assert.equal(await raw(`${bobSummary}/lastMessage`), 'Tudo bem?');
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm3', 'Sim!', false)));
    assert.equal(await raw(`${aliceSummary}/unreadCount`), 1);
    assert.equal(await raw(`${bobSummary}/lastSenderUid`), BOB.uid);
  });

  it('should allow the exact app send on every message (own unreadCount 0 each time)', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'De novo')));
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm3', 'Oi')));
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm4', 'Ok')));
    // m1, m2 → 2; Bob envia m3 (zera o próprio); m4 → 1
    assert.equal(await raw(`${bobSummary}/unreadCount`), 1);
    assert.equal(await raw(`${aliceSummary}/unreadCount`), 0);
    // W17 como o app faz: lê o próprio contador e zera
    const own = await assertSucceeds(db(BOB).ref(`${bobSummary}/unreadCount`).get());
    assert.equal(own.val(), 1);
    await assertSucceeds(db(BOB).ref().update({ [`${bobSummary}/unreadCount`]: 0 }));
  });

  it('should reject my-side name or email that differ from users/{other} (stale contact copy)', async () => {
    await ready();
    await seed({ [`users/${BOB.uid}/name`]: 'Bob Novo' });
    await assertFails(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    const withoutMySideName = { ...w11(ALICE, BOB, 'm1') };
    delete withoutMySideName[`${aliceSummary}/name`];
    delete withoutMySideName[`${aliceSummary}/email`];
    await assertSucceeds(db(ALICE).ref().update(withoutMySideName));
  });

  it('should let the owner reset their own unreadCount when opening the chat (W17)', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertSucceeds(db(BOB).ref(`${bobSummary}/unreadCount`).set(0));
    assert.equal(await raw(`${bobSummary}/unreadCount`), 0);
    await assertFails(db(BOB).ref(`${bobSummary}/unreadCount`).set(5));
    await assertFails(db(BOB).ref(`${bobSummary}/unreadCount`).set(-1));
  });

  it('should reject another user resetting or changing my counter', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'Oi', false)));
    await assertFails(db(ALICE).ref(`${bobSummary}/unreadCount`).set(0));
    await assertFails(db(ALICE).ref(`${bobSummary}/unreadCount`).set(INC));
    await assertFails(db(EVE).ref(`${bobSummary}/unreadCount`).set(0));
  });

  it('should reject adding more than 1 to unreadCount in a send', async () => {
    await ready();
    const twice = {
      ...w11(ALICE, BOB, 'm1'),
      [`${bobSummary}/unreadCount`]: { '.sv': { increment: 2 } },
    };
    await assertFails(db(ALICE).ref().update(twice));
    await assertFails(db(ALICE).ref().update({ ...w11(ALICE, BOB, 'm1'), [`${bobSummary}/unreadCount`]: 5 }));
    await assertFails(db(ALICE).ref().update({ ...w11(ALICE, BOB, 'm1'), [`${bobSummary}/unreadCount`]: 0 }));
  });

  it('should reject writing only the summary, without the message in the same update', async () => {
    await ready();
    const withoutMessage = { ...w11(ALICE, BOB, 'm1') };
    delete withoutMessage[`messages/${id}/m1`];
    await assertFails(db(ALICE).ref().update(withoutMessage));
    // apontar para uma mensagem que já existia também é negado
    await seed({ [`messages/${id}/old`]: { senderUid: ALICE.uid, type: 'text', text: 'Oi!', createdAt: 1 } });
    const oldMessage = { ...w11(ALICE, BOB, 'old') };
    delete oldMessage[`messages/${id}/old`];
    await assertFails(db(ALICE).ref().update(oldMessage));
  });

  it('should reject a preview text, type, sender or date different from the message', async () => {
    await ready();
    const base = w11(ALICE, BOB, 'm1');
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/lastMessage`]: 'Outro texto' }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${aliceSummary}/lastMessage`]: 'Outro texto' }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/lastMessageType`]: 'image' }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/lastSenderUid`]: BOB.uid }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/updatedAt`]: Date.now() - 60_000 }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${aliceSummary}/updatedAt`]: Date.now() + 60_000 }));
  });

  it('should reject a name or email different from users/{other}, and extra fields', async () => {
    await ready();
    const base = w11(ALICE, BOB, 'm1');
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/name`]: 'Outra' }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/email`]: EVE.email }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${aliceSummary}/name`]: 'Outro' }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/extra`]: 1 }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/lastMessageId`]: 'm1/text' }));
  });

  it('should keep archivedAt and clearedAt owner-only (W18/W19)', async () => {
    await ready();
    const base = w11(ALICE, BOB, 'm1');
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/archivedAt`]: NOW }));
    await assertFails(db(ALICE).ref().update({ ...base, [`${bobSummary}/clearedAt`]: NOW }));
    await assertSucceeds(db(ALICE).ref().update(base));
    await assertSucceeds(db(BOB).ref(`${bobSummary}/archivedAt`).set(NOW));
    await assertSucceeds(db(BOB).ref().update({ [`${bobSummary}/clearedAt`]: NOW, [`${bobSummary}/unreadCount`]: 0 }));
    await assertFails(db(BOB).ref(`${bobSummary}/archivedAt`).set(1));
    await assertSucceeds(db(BOB).ref(`${bobSummary}/archivedAt`).remove());
    // o envio seguinte não apaga archivedAt/clearedAt do dono
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'Oi', false)));
    assert.equal(typeof (await raw(`${bobSummary}/clearedAt`)), 'number');
  });

  it('should let only the owner delete their summary', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertFails(db(ALICE).ref(bobSummary).remove());
    await assertFails(db(EVE).ref(bobSummary).remove());
    await assertSucceeds(db(BOB).ref(bobSummary).remove());
  });

  it('should reject anonymous users and non-participants', async () => {
    await ready();
    await assertFails(anonDb().ref().update(w11(ALICE, BOB, 'm1')));
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    await assertFails(db(EVE).ref(`${bobSummary}/lastMessage`).set('spam'));
    await assertFails(db(EVE).ref(`conversations/${EVE.uid}/${id}/unreadCount`).set(0));
    // Alice não grava o resumo de quem não participa do chat
    await assertFails(
      db(ALICE).ref().update({
        ...w11(ALICE, BOB, 'm2', 'Oi', false),
        [`conversations/${EVE.uid}/${id}/unreadCount`]: INC,
      }),
    );
    await assertFails(db(EVE).ref(`conversations/${ALICE.uid}`).get());
    await assertFails(db(BOB).ref(`conversations/${ALICE.uid}`).get());
  });

  it('should reject old-format, reversed and group keys', async () => {
    await ready();
    const summary = {
      lastMessageId: 'm1',
      lastMessage: 'Oi!',
      lastMessageType: 'text',
      lastSenderUid: ALICE.uid,
      updatedAt: NOW,
      unreadCount: 0,
    };
    await assertFails(db(ALICE).ref(`conversations/${ALICE.uid}/${BOB.uid}`).set(summary));
    await assertFails(db(ALICE).ref(`conversations/${ALICE.uid}/bob_alice`).set(summary));
    await assertFails(db(ALICE).ref(`conversations/${ALICE.uid}/groupid`).set(summary));
  });

  it('should let the owner read their summaries', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
    const snapshot = await assertSucceeds(db(BOB).ref(`conversations/${BOB.uid}`).get());
    assert.equal(snapshot.child(`${id}/lastMessageId`).val(), 'm1');
  });
});

// STEP-REQ-01 / DM-7 (FR-REQ-001 a 005, BR-REQ-001/003/004/006/008/010; Q-REQ-2 = B).
// Par contactRequests/{to}/{from} ⇄ sentRequests/{from}/{to}. Sem expiração e sem
// declinedRequests (STEP-REQ-02 adiado); bloqueio (W9) no STEP-CON-02.
describe('pedidos enviados (sentRequests): par, cancelar, recusar e aceitar', () => {
  const read = async (path: string) => {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  };
  const toBob = `contactRequests/${BOB.uid}/${ALICE.uid}`;
  const sentToBob = `sentRequests/${ALICE.uid}/${BOB.uid}`;

  it('should write both sides of a request with the same server createdAt (W3)', async () => {
    await seedUsers();
    await assertSucceeds(db(ALICE).ref().update(w3(ALICE, BOB)));
    const received = await read(`${toBob}/createdAt`);
    assert.equal(typeof received, 'number');
    assert.equal(await read(`${sentToBob}/createdAt`), received);
  });

  it('should accept an optional name in sentRequests and reject invalid fields', async () => {
    await seedUsers();
    const withSent = (sent: Record<string, unknown>) => ({
      ...w3(ALICE, BOB),
      [sentToBob]: { email: BOB.email, createdAt: NOW, ...sent },
    });
    await assertFails(db(ALICE).ref().update(withSent({ name: '' })));
    await assertFails(db(ALICE).ref().update(withSent({ name: 'x'.repeat(61) })));
    await assertFails(db(ALICE).ref().update(withSent({ name: 42 })));
    await assertFails(db(ALICE).ref().update(withSent({ email: 'b' })));
    await assertFails(db(ALICE).ref().update(withSent({ email: `${'x'.repeat(250)}@b.co` })));
    await assertFails(db(ALICE).ref().update(withSent({ email: 7 })));
    await assertFails(db(ALICE).ref().update(withSent({ extra: true })));
    await assertFails(
      db(ALICE).ref().update({ ...w3(ALICE, BOB), [sentToBob]: { createdAt: NOW } }),
    );
    await assertSucceeds(db(ALICE).ref().update(withSent({ name: BOB.name })));
  });

  it('should reject a received request without sentRequests in the same update, and the reverse', async () => {
    await seedUsers();
    const pair = w3(ALICE, BOB);
    await assertFails(db(ALICE).ref().update({ [toBob]: pair[toBob] }));
    await assertFails(db(ALICE).ref().update({ [sentToBob]: pair[sentToBob] }));
    await assertFails(db(ALICE).ref(sentToBob).set({ email: BOB.email, createdAt: NOW }));
  });

  it('should reject a sentRequests entry paired with a different recipient', async () => {
    await seedUsers();
    await assertFails(
      db(ALICE)
        .ref()
        .update({
          [toBob]: w3(ALICE, BOB)[toBob],
          [`sentRequests/${ALICE.uid}/${EVE.uid}`]: { email: EVE.email, createdAt: NOW },
        }),
    );
  });

  it('should reject a forged createdAt in sentRequests', async () => {
    await seedUsers();
    for (const createdAt of [Date.now() - 60_000, Date.now() + 60_000, 'ontem']) {
      await assertFails(
        db(ALICE)
          .ref()
          .update({ ...w3(ALICE, BOB), [sentToBob]: { email: BOB.email, createdAt } }),
      );
    }
  });

  it('should reject writing sentRequests in another user list', async () => {
    await seedUsers();
    await assertFails(db(EVE).ref().update(w3(ALICE, BOB)));
    await assertFails(
      db(EVE)
        .ref()
        .update({
          ...w3(EVE, BOB),
          [`sentRequests/${ALICE.uid}/${BOB.uid}`]: { email: BOB.email, createdAt: NOW },
        }),
    );
  });

  it('should reject W3 to yourself, to a missing user, to a contact or to a deleted account', async () => {
    await seedUsers();
    await assertFails(db(ALICE).ref().update(w3(ALICE, ALICE)));
    const ghost = { uid: 'ghost', email: 'ghost@example.com', name: 'Ghost' };
    await assertFails(db(ALICE).ref().update(w3(ALICE, ghost)));
    await seedContacts();
    await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
    await seed({ [`deletedUsers/${EVE.uid}`]: { deletedAt: 1 } });
    await assertFails(db(ALICE).ref().update(w3(ALICE, EVE)));
  });

  it('should reject a crossed request, even when the opposite one is 31 days old', async () => {
    await seedUsers();
    await seedRequest(BOB, ALICE, Date.now() - 31 * DAY);
    await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
  });

  it('should reject overwriting a pending request (recent or 31 days old) and keep its createdAt', async () => {
    await seedUsers();
    const old = Date.now() - 31 * DAY;
    await seedRequest(ALICE, BOB, old);
    await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
    await assertFails(db(ALICE).ref(`${sentToBob}/createdAt`).set(NOW));
    await assertFails(db(ALICE).ref(`${sentToBob}/email`).set('outro@example.com'));
    assert.equal(await read(`${toBob}/createdAt`), old);
    assert.equal(await read(`${sentToBob}/createdAt`), old);

    await seedRequest(ALICE, EVE, Date.now() - 1000);
    await assertFails(db(ALICE).ref().update(w3(ALICE, EVE)));
  });

  it('should only let the sender read their sentRequests', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(ALICE).ref(`sentRequests/${ALICE.uid}`).get());
    await assertFails(db(BOB).ref(`sentRequests/${ALICE.uid}`).get());
    await assertFails(db(BOB).ref(sentToBob).get());
    await assertFails(db(EVE).ref(`sentRequests/${ALICE.uid}`).get());
    await assertFails(db(EVE).ref(`contactRequests/${ALICE.uid}`).get());
    await assertFails(db(EVE).ref('sentRequests').get());
    await assertFails(anonDb().ref(`sentRequests/${ALICE.uid}`).get());
  });

  it('should let the sender cancel, deleting both sides (W4)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    assert.equal(await read(toBob), null);
    assert.equal(await read(sentToBob), null);
  });

  it('should reject the sender deleting only one side of the pair', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(ALICE).ref(toBob).remove());
    await assertFails(db(ALICE).ref(sentToBob).remove());
  });

  it('should reject a third party deleting a request between two other users', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(EVE).ref(toBob).remove());
    await assertFails(db(EVE).ref(sentToBob).remove());
    await assertFails(db(EVE).ref().update(dropRequest(ALICE, BOB)));
  });

  it('should let the recipient decline, deleting the sender sentRequests too (W5)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
    assert.equal(await read(toBob), null);
    assert.equal(await read(sentToBob), null);
  });

  it('should reject the recipient deleting only the sender sentRequests', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(BOB).ref(sentToBob).remove());
  });

  it('should reject the recipient deleting only the received request, leaving sentRequests', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(db(BOB).ref(toBob).remove());
  });

  it('should reject a third party deleting sentRequests together with their own received request', async () => {
    await seedUsers();
    await seedRequest(BOB, ALICE);
    await seedRequest(BOB, EVE);
    await assertFails(
      db(EVE)
        .ref()
        .update({
          [`sentRequests/${BOB.uid}/${ALICE.uid}`]: null,
          [`contactRequests/${ALICE.uid}/${BOB.uid}`]: null,
        }),
    );
    await assertFails(
      db(EVE)
        .ref()
        .update({
          ...dropRequest(BOB, EVE),
          [`sentRequests/${BOB.uid}/${ALICE.uid}`]: null,
        }),
    );
  });

  it('should reject the recipient deleting the sender sentRequests outside accept or decline', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await seedRequest(EVE, BOB);
    // apaga o enviado de Alice junto com o pedido de Eve (outro par)
    await assertFails(
      db(BOB)
        .ref()
        .update({ ...dropRequest(EVE, BOB), [sentToBob]: null }),
    );
    // enviado de Alice sem o recebido correspondente: o destinatário não apaga
    await seed({ [toBob]: null });
    await assertFails(db(BOB).ref(sentToBob).remove());
    await assertFails(db(BOB).ref().update(dropRequest(ALICE, BOB)));
  });

  it('should let the sender resend right after a decline (W5 then W3)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
    await assertSucceeds(db(ALICE).ref().update(w3(ALICE, BOB)));
  });

  it('should accept a decline or cancel whose paths are already gone (no effect)', async () => {
    await seedUsers();
    await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
  });

  it('should let the recipient accept, deleting both sides of the request (W6)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(w6(ALICE, BOB)));
    assert.equal(await read(toBob), null);
    assert.equal(await read(sentToBob), null);
    assert.notEqual(await read(`contacts/${ALICE.uid}/${BOB.uid}`), null);
    assert.notEqual(await read(`contacts/${BOB.uid}/${ALICE.uid}`), null);
  });

  it('should allow accepting a 31-day-old request (no expiry)', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB, Date.now() - 31 * DAY);
    await assertSucceeds(db(BOB).ref().update(w6(ALICE, BOB)));
  });

  it('should reject accepting without deleting the sender sentRequests', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    const { [sentToBob]: _omit, ...withoutSent } = w6(ALICE, BOB);
    await assertFails(db(BOB).ref().update(withoutSent));
  });

  it('should reject accepting after the sender cancelled, and make a cancel after accept a no-op', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    await assertFails(db(BOB).ref().update(w6(ALICE, BOB)));

    await seedRequest(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(w6(ALICE, BOB)));
    await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
    assert.notEqual(await read(`contacts/${ALICE.uid}/${BOB.uid}`), null);
    assert.notEqual(await read(`contacts/${BOB.uid}/${ALICE.uid}`), null);
  });

  it('should reject sending, cancelling, declining and accepting from a deleted account where it creates data', async () => {
    await seedUsers();
    await seedRequest(EVE, ALICE);
    await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
    await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
    await assertFails(db(ALICE).ref().update(w6(EVE, ALICE)));
    await assertSucceeds(db(ALICE).ref().update(dropRequest(EVE, ALICE)));
  });

  it('should reject anonymous users on sentRequests', async () => {
    await seedUsers();
    await seedRequest(ALICE, BOB);
    await assertFails(anonDb().ref(`sentRequests/${ALICE.uid}`).get());
    await assertFails(anonDb().ref(sentToBob).remove());
    await assertFails(
      anonDb().ref(`sentRequests/${EVE.uid}/${BOB.uid}`).set({ email: BOB.email, createdAt: NOW }),
    );
    await assertFails(anonDb().ref().update(dropRequest(ALICE, BOB)));
  });
});

describe('bloqueios (blocks, STEP-CON-02)', () => {
  type BlockCopy = { name: string; email: string };

  /** W9 (write-sets): sempre as 7 linhas, mesmo sem contato nem pedido. */
  const w9 = (
    me: TestUser,
    blocked: TestUser,
    copy: BlockCopy = { name: blocked.name, email: blocked.email },
  ): Record<string, unknown> => ({
    [`blocks/${me.uid}/${blocked.uid}`]: { ...copy, createdAt: NOW },
    [`contacts/${me.uid}/${blocked.uid}`]: null,
    [`contacts/${blocked.uid}/${me.uid}`]: null,
    [`contactRequests/${me.uid}/${blocked.uid}`]: null,
    [`sentRequests/${blocked.uid}/${me.uid}`]: null,
    [`contactRequests/${blocked.uid}/${me.uid}`]: null,
    [`sentRequests/${me.uid}/${blocked.uid}`]: null,
  });

  /** W9 sem algumas linhas (para provar que «BLOCK_CLEAN» exige todas). */
  const w9Without = (me: TestUser, blocked: TestUser, ...paths: string[]) => {
    const changes = w9(me, blocked);
    for (const path of paths) {
      delete changes[path];
    }
    return changes;
  };

  /** Bloqueio já gravado, com `createdAt` fixo. */
  const seedBlock = (me: TestUser, blocked: TestUser) =>
    seed({
      [`blocks/${me.uid}/${blocked.uid}`]: {
        name: blocked.name,
        email: blocked.email,
        createdAt: 1,
      },
    });

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  const blockPath = `blocks/${ALICE.uid}/${BOB.uid}`;

  describe('gravar, ler e desbloquear', () => {
    it('should let Alice block a contact: both contact sides go and createdAt is the server time', async () => {
      await seedUsers();
      await seedContacts();
      const startedAt = Date.now();
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      assert.equal(await read(`contacts/${ALICE.uid}/${BOB.uid}`), null);
      assert.equal(await read(`contacts/${BOB.uid}/${ALICE.uid}`), null);
      const createdAt = await read(`${blockPath}/createdAt`);
      assert.equal(typeof createdAt, 'number');
      assert.ok((createdAt as number) >= startedAt - 60_000);
    });

    it('should allow blocking without a contact or a request (deleting missing paths)', async () => {
      await seedUsers();
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
    });

    it('should remove the blocked user pending request from both sides (BR-CON-007)', async () => {
      await seedUsers();
      await seedRequest(BOB, ALICE);
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      assert.equal(await read(`contactRequests/${ALICE.uid}/${BOB.uid}`), null);
      assert.equal(await read(`sentRequests/${BOB.uid}/${ALICE.uid}`), null);
    });

    it('should cancel my own pending request to the blocked user on both sides', async () => {
      await seedUsers();
      await seedRequest(ALICE, BOB);
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      assert.equal(await read(`contactRequests/${BOB.uid}/${ALICE.uid}`), null);
      assert.equal(await read(`sentRequests/${ALICE.uid}/${BOB.uid}`), null);
    });

    it('should reject a block alone that leaves the existing contact', async () => {
      await seedUsers();
      await seedContacts();
      await assertFails(
        db(ALICE)
          .ref(blockPath)
          .set({ name: BOB.name, email: BOB.email, createdAt: NOW }),
      );
    });

    it('should reject a W9 without the other contact side', async () => {
      await seedUsers();
      await seedContacts();
      await assertFails(
        db(ALICE)
          .ref()
          .update(w9Without(ALICE, BOB, `contacts/${BOB.uid}/${ALICE.uid}`)),
      );
    });

    it('should reject a W9 that keeps the blocked user pending request', async () => {
      await seedUsers();
      await seedRequest(BOB, ALICE);
      await assertFails(
        db(ALICE)
          .ref()
          .update(
            w9Without(
              ALICE,
              BOB,
              `contactRequests/${ALICE.uid}/${BOB.uid}`,
              `sentRequests/${BOB.uid}/${ALICE.uid}`,
            ),
          ),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update(w9Without(ALICE, BOB, `sentRequests/${BOB.uid}/${ALICE.uid}`)),
      );
    });

    it('should reject deleting the blocked user sentRequests alone', async () => {
      await seedUsers();
      await seedRequest(BOB, ALICE);
      await assertFails(
        db(ALICE).ref(`sentRequests/${BOB.uid}/${ALICE.uid}`).remove(),
      );
    });

    it('should reject a W9 that keeps my own pending request', async () => {
      await seedUsers();
      await seedRequest(ALICE, BOB);
      await assertFails(
        db(ALICE)
          .ref()
          .update(
            w9Without(
              ALICE,
              BOB,
              `contactRequests/${BOB.uid}/${ALICE.uid}`,
              `sentRequests/${ALICE.uid}/${BOB.uid}`,
            ),
          ),
      );
    });

    it('should reject a client createdAt, an extra field, long or non-string name and email', async () => {
      await seedUsers();
      const withBlock = (block: Record<string, unknown>) => ({
        ...w9(ALICE, BOB),
        [blockPath]: block,
      });
      const valid = { name: BOB.name, email: BOB.email };
      await assertFails(
        db(ALICE).ref().update(withBlock({ ...valid, createdAt: 1 })),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update(withBlock({ ...valid, createdAt: NOW, extra: true })),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update(withBlock({ ...valid, name: 'a'.repeat(61), createdAt: NOW })),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update(
            withBlock({ ...valid, email: 'a'.repeat(255), createdAt: NOW }),
          ),
      );
      await assertFails(
        db(ALICE).ref().update(withBlock({ ...valid, name: 1, createdAt: NOW })),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update(withBlock({ ...valid, email: false, createdAt: NOW })),
      );
      await assertFails(
        db(ALICE).ref().update(withBlock({ email: BOB.email, createdAt: NOW })),
      );
    });

    it('should accept empty name and email (summary without a name)', async () => {
      await seedUsers();
      await assertSucceeds(
        db(ALICE).ref().update(w9(ALICE, BOB, { name: '', email: '' })),
      );
    });

    it('should reject blocking oneself or a uid without a profile', async () => {
      await seedUsers();
      await assertFails(db(ALICE).ref().update(w9(ALICE, ALICE)));
      const ghost = { uid: 'ghost', email: 'ghost@example.com', name: 'Ghost' };
      await assertFails(db(ALICE).ref().update(w9(ALICE, ghost)));
    });

    it('should reject writing an existing block again or changing its name', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(db(ALICE).ref().update(w9(ALICE, BOB)));
      await assertFails(db(ALICE).ref(`${blockPath}/name`).set('Outro'));
      assert.equal(await read(`${blockPath}/createdAt`), 1);
    });

    it('should let Alice read her own block list', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      const list = await assertSucceeds(db(ALICE).ref(`blocks/${ALICE.uid}`).get());
      assert.equal(list.child(BOB.uid).child('name').val(), BOB.name);
    });

    it('should deny the blocked user and a third party reading the block list', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(db(BOB).ref(`blocks/${ALICE.uid}`).get());
      await assertFails(db(BOB).ref(blockPath).get());
      await assertFails(db(EVE).ref(`blocks/${ALICE.uid}`).get());
      await assertFails(db(EVE).ref(blockPath).get());
    });

    it('should deny a third party writing or deleting another user blocks', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(
        db(EVE)
          .ref(`blocks/${ALICE.uid}/${EVE.uid}`)
          .set({ name: EVE.name, email: EVE.email, createdAt: NOW }),
      );
      await assertFails(db(EVE).ref(blockPath).remove());
      await assertFails(db(BOB).ref(blockPath).remove());
    });

    it('should deny anonymous users reading or writing blocks', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(anonDb().ref(`blocks/${ALICE.uid}`).get());
      await assertFails(anonDb().ref(blockPath).remove());
      await assertFails(
        anonDb()
          .ref(`blocks/${ALICE.uid}/${EVE.uid}`)
          .set({ name: EVE.name, email: EVE.email, createdAt: NOW }),
      );
    });

    it('should deny a deleted account creating a block but let it delete its own', async () => {
      await seedUsers();
      await seedBlock(ALICE, EVE);
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w9(ALICE, BOB)));
      await assertSucceeds(db(ALICE).ref(`blocks/${ALICE.uid}/${EVE.uid}`).remove());
    });

    it('should let Alice unblock (W10) and then Bob send a request again (BR-CON-004)', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertSucceeds(db(ALICE).ref().update({ [blockPath]: null }));
      await assertSucceeds(db(BOB).ref().update(w3(BOB, ALICE)));
    });

    it('should not recreate the contact or a request when unblocking', async () => {
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      await assertSucceeds(db(ALICE).ref().update({ [blockPath]: null }));
      assert.equal(await read(blockPath), null);
      assert.equal(await read(`contacts/${ALICE.uid}/${BOB.uid}`), null);
      assert.equal(await read(`contacts/${BOB.uid}/${ALICE.uid}`), null);
      assert.equal(await read(`contactRequests/${ALICE.uid}`), null);
      assert.equal(await read(`contactRequests/${BOB.uid}`), null);
    });

    it('should accept unblocking a block that no longer exists', async () => {
      await seedUsers();
      await assertSucceeds(db(ALICE).ref().update({ [blockPath]: null }));
    });
  });

  describe('pedidos com bloqueio («REQ_CREATE_OK»)', () => {
    it('should deny the blocked user sending a request to the blocker', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(db(BOB).ref().update(w3(BOB, ALICE)));
    });

    it('should deny the blocker sending a request to the blocked user (BR-CON-008)', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
    });

    it('should still allow a request between users without a block', async () => {
      await seedUsers();
      await seedBlock(ALICE, BOB);
      await assertSucceeds(db(BOB).ref().update(w3(BOB, EVE)));
    });

    it('should let both block each other and then deny requests both ways', async () => {
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      await assertSucceeds(db(BOB).ref().update(w9(BOB, ALICE)));
      await assertFails(db(ALICE).ref().update(w3(ALICE, BOB)));
      await assertFails(db(BOB).ref().update(w3(BOB, ALICE)));
    });

    it('should deny resending after a block from the received request and write nothing (S-CON-1)', async () => {
      await seedUsers();
      await seedRequest(BOB, ALICE);
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      await assertFails(db(BOB).ref().update(w3(BOB, ALICE)));
      assert.equal(await read(`contactRequests/${ALICE.uid}/${BOB.uid}`), null);
      assert.equal(await read(`sentRequests/${BOB.uid}/${ALICE.uid}`), null);
    });
  });

  describe('mensagens e resumos com bloqueio («CAN_SEND», «NO_BLOCK_OWNER»)', () => {
    const id = chatId(ALICE.uid, BOB.uid);
    const aliceSummary = `conversations/${ALICE.uid}/${id}`;

    /** Contato nos dois lados e o bloqueio: estado que o W9 não deixa existir. */
    async function contactsAndBlock(blocker: TestUser, blocked: TestUser) {
      await seedUsers();
      await seedContacts();
      await seedBlock(blocker, blocked);
    }

    it('should deny the blocked user and the blocker sending a message', async () => {
      await contactsAndBlock(ALICE, BOB);
      await assertFails(db(BOB).ref().update(w11(BOB, ALICE, 'm1')));
      await assertFails(db(ALICE).ref().update(w11(ALICE, BOB, 'm2')));
    });

    it('should not let a block with someone else affect a chat between contacts', async () => {
      await seedUsers();
      await seedContacts();
      await seedBlock(ALICE, EVE);
      await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
      await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2', 'Oi', false)));
    });

    it('should let Bob write the name on Alice summary without a block and deny it with one', async () => {
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
      await assertSucceeds(db(BOB).ref(`${aliceSummary}/name`).set(BOB.name));
      await seedBlock(ALICE, BOB);
      await assertFails(db(BOB).ref(`${aliceSummary}/name`).set(BOB.name));
      await env.clearDatabase();
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
      await seedBlock(BOB, ALICE);
      await assertFails(db(BOB).ref(`${aliceSummary}/name`).set(BOB.name));
    });

    it('should let the blocker reset their own unreadCount with the block active', async () => {
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm1')));
      await seedBlock(ALICE, BOB);
      await assertSucceeds(db(ALICE).ref(`${aliceSummary}/unreadCount`).set(0));
    });

    it('should let both read the history page and a message by id with the block active (BR-CON-002)', async () => {
      await seedUsers();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1')));
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      for (const user of [ALICE, BOB]) {
        await assertSucceeds(
          db(user)
            .ref(`messages/${id}`)
            .orderByChild('createdAt')
            .limitToLast(100)
            .get(),
        );
        await assertSucceeds(db(user).ref(`messages/${id}/m1`).get());
      }
    });
  });
});

describe('perfil público (publicProfiles, STEP-PRF-01)', () => {
  const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };

  const ppPath = (user: TestUser) => `publicProfiles/${user.uid}`;

  /**
   * W2 (editar nome) e W1b (criação tardia), exatamente como o app grava
   * (write-sets): nome em `users` e no perfil público, `updatedAt` do servidor e
   * o próprio índice de e-mail (conta antiga sem índice, data-model §11 passo 2).
   */
  const w2 = (
    user: TestUser,
    name: unknown = user.name,
    overrides: Record<string, unknown> = {},
  ): Record<string, unknown> => ({
    [`users/${user.uid}/name`]: name,
    [`${ppPath(user)}/name`]: name,
    [`${ppPath(user)}/updatedAt`]: NOW,
    [`userEmails/${emailKey(user.email)}`]: user.uid,
    ...overrides,
  });

  /** W1 (cadastro / "Complete seu cadastro") com o perfil público. */
  const w1 = (user: TestUser, publicName: string = user.name) => ({
    [`users/${user.uid}`]: { name: user.name, email: user.email, createdAt: NOW },
    [`userEmails/${emailKey(user.email)}`]: user.uid,
    [`${ppPath(user)}/name`]: publicName,
    [`${ppPath(user)}/updatedAt`]: NOW,
  });

  /** W8 (remover contato). */
  const w8 = (me: TestUser, other: TestUser) => ({
    [`contacts/${me.uid}/${other.uid}`]: null,
    [`contacts/${other.uid}/${me.uid}`]: null,
  });

  /** W9 (bloquear): as 7 linhas de write-sets. */
  const w9 = (me: TestUser, blocked: TestUser) => ({
    [`blocks/${me.uid}/${blocked.uid}`]: { name: blocked.name, email: blocked.email, createdAt: NOW },
    [`contacts/${me.uid}/${blocked.uid}`]: null,
    [`contacts/${blocked.uid}/${me.uid}`]: null,
    [`contactRequests/${me.uid}/${blocked.uid}`]: null,
    [`sentRequests/${blocked.uid}/${me.uid}`]: null,
    [`contactRequests/${blocked.uid}/${me.uid}`]: null,
    [`sentRequests/${me.uid}/${blocked.uid}`]: null,
  });

  /** Perfis públicos já gravados (iguais a `users`), com `updatedAt` fixo. */
  const seedPublicProfiles = () =>
    seed(
      Object.fromEntries(
        [ALICE, BOB, EVE].map(user => [ppPath(user), { name: user.name, updatedAt: 1 }]),
      ),
    );

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  const canRead = (reader: TestUser, owner: TestUser) =>
    assertSucceeds(db(reader).ref(ppPath(owner)).get());
  const cannotRead = (reader: TestUser, owner: TestUser) =>
    assertFails(db(reader).ref(ppPath(owner)).get());

  describe('gravar (W1, W1b, W2)', () => {
    it('should create profile, email index and public profile in one update (W1)', async () => {
      await assertSucceeds(db(ALICE).ref().update(w1(ALICE)));
      assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
      assert.equal(typeof (await read(`${ppPath(ALICE)}/updatedAt`)), 'number');
    });

    it('should reject W1 when the public name differs from users/name', async () => {
      await assertFails(db(ALICE).ref().update(w1(ALICE, 'Outra')));
    });

    it('should create a missing public profile for an old account (W1b)', async () => {
      await seedUsers();
      await assertSucceeds(db(ALICE).ref().update(w2(ALICE)));
      assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
    });

    it('should allow W1b with only the public profile paths when the name matches users', async () => {
      await seedUsers();
      await assertSucceeds(
        db(ALICE)
          .ref()
          .update({ [`${ppPath(ALICE)}/name`]: ALICE.name, [`${ppPath(ALICE)}/updatedAt`]: NOW }),
      );
      await assertFails(
        db(BOB)
          .ref()
          .update({ [`${ppPath(BOB)}/name`]: 'Outro', [`${ppPath(BOB)}/updatedAt`]: NOW }),
      );
    });

    it('should edit the name in users and publicProfiles together (W2)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await assertSucceeds(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
      assert.equal(await read(`users/${ALICE.uid}/name`), 'Alice Souza');
      assert.equal(await read(`${ppPath(ALICE)}/name`), 'Alice Souza');
      assert.notEqual(await read(`${ppPath(ALICE)}/updatedAt`), 1);
    });

    it('should reject changing only one copy of the name when the public profile exists', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await assertFails(db(ALICE).ref(`users/${ALICE.uid}/name`).set('Alice Souza'));
      await assertFails(
        db(ALICE)
          .ref()
          .update({ [`${ppPath(ALICE)}/name`]: 'Alice Souza', [`${ppPath(ALICE)}/updatedAt`]: NOW }),
      );
    });

    it('should require the email index in W2 for an old account without it (data-model §11 step 2)', async () => {
      await seed({
        [`users/${ALICE.uid}`]: profile(ALICE),
        [ppPath(ALICE)]: { name: ALICE.name, updatedAt: 1 },
      });
      const withoutIndex = w2(ALICE, 'Alice Souza');
      delete withoutIndex[`userEmails/${emailKey(ALICE.email)}`];
      await assertFails(db(ALICE).ref().update(withoutIndex));
      await assertSucceeds(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
      assert.equal(await read(`userEmails/${emailKey(ALICE.email)}`), ALICE.uid);
    });

    it('should reject W2 when the email index belongs to another uid', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seed({ [`userEmails/${emailKey(ALICE.email)}`]: EVE.uid });
      await assertFails(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
    });

    it('should reject another user writing or deleting my public profile (BR-PRF-004)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await assertFails(
        db(EVE)
          .ref()
          .update({ [`${ppPath(ALICE)}/name`]: ALICE.name, [`${ppPath(ALICE)}/updatedAt`]: NOW }),
      );
      await assertFails(db(EVE).ref(ppPath(ALICE)).set({ name: ALICE.name, updatedAt: NOW }));
      await assertFails(db(EVE).ref().update(w2(ALICE, 'Hackeada')));
      await assertFails(db(EVE).ref(ppPath(ALICE)).remove());
      await assertFails(anonDb().ref().update(w2(ALICE)));
      assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
    });

    it('should reject a name outside 1–60 characters or with spaces at the ends (BR-PRF-001)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      for (const name of ['', ' ', 'a'.repeat(61), ' Alice', 'Alice ', 42, true]) {
        await assertFails(db(ALICE).ref().update(w2(ALICE, name)));
      }
      for (const name of ['a'.repeat(60), 'r', 'Ana Maria']) {
        await assertSucceeds(db(ALICE).ref().update(w2(ALICE, name)));
      }
    });

    it('should reject a client updatedAt or a write without updatedAt', async () => {
      await seedUsers();
      await seedPublicProfiles();
      for (const updatedAt of [1, Date.now(), Date.now() + 60_000, '1', null]) {
        await assertFails(
          db(ALICE)
            .ref()
            .update(w2(ALICE, 'Alice Souza', { [`${ppPath(ALICE)}/updatedAt`]: updatedAt })),
        );
      }
      const withoutUpdatedAt = w2(ALICE, 'Alice Souza');
      delete withoutUpdatedAt[`${ppPath(ALICE)}/updatedAt`];
      await assertFails(db(ALICE).ref().update(withoutUpdatedAt));
    });

    it('should reject a public profile missing the name', async () => {
      await seedUsers();
      await assertFails(db(ALICE).ref(ppPath(ALICE)).set({ updatedAt: NOW }));
    });

    it('should reject any extra field in the public profile', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await assertFails(
        db(ALICE)
          .ref()
          .update(w2(ALICE, ALICE.name, { [`${ppPath(ALICE)}/email`]: ALICE.email })),
      );
    });

    describe('foto compacta (STEP-PRF-02, BR-PRF-002)', () => {
      const PREFIX = 'data:image/jpeg;base64,';
      /** Data URL válida com exatamente `length` caracteres. */
      const jpeg = (length: number) => PREFIX + 'A'.repeat(length - PREFIX.length);
      const VALID = `${PREFIX}/9j/4AAQSkZJRgABAQ+/w==`;

      /** Definir a foto (write-sets "Foto"): campo a campo, com updatedAt. */
      const setPhoto = (user: TestUser, photo: unknown) => ({
        [`${ppPath(user)}/photo`]: photo,
        [`${ppPath(user)}/updatedAt`]: NOW,
      });

      const seedPhoto = (user: TestUser, photo = VALID) =>
        seed({ [ppPath(user)]: { name: user.name, photo, updatedAt: 1 } });

      it('should accept a valid photo, including exactly 20503 characters, and renew updatedAt', async () => {
        await seedUsers();
        await seedPublicProfiles();
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, VALID)));
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
        assert.notEqual(await read(`${ppPath(ALICE)}/updatedAt`), 1);
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, jpeg(20503))));
        assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
      });

      it('should accept the photo together with a name change (W2) and on creation (W1)', async () => {
        await seedUsers();
        await seedPublicProfiles();
        await assertSucceeds(
          db(ALICE).ref().update(w2(ALICE, 'Alice Souza', { [`${ppPath(ALICE)}/photo`]: VALID })),
        );
        await env.clearDatabase();
        await assertSucceeds(
          db(BOB).ref().update({ ...w1(BOB), [`${ppPath(BOB)}/photo`]: VALID }),
        );
      });

      it('should reject a wrong prefix, non-base64 characters, non-strings, empty data and over 20503 characters', async () => {
        await seedUsers();
        await seedPublicProfiles();
        for (const photo of [
          'data:image/png;base64,AAAA',
          'DATA:IMAGE/JPEG;BASE64,AAAA',
          '/9j/4AAQSkZJRg==',
          `${PREFIX}AA AA`,
          `${PREFIX}AA<script>`,
          `${PREFIX}AAAA===`,
          PREFIX,
          '',
          jpeg(20504),
          42,
          true,
          { data: VALID },
        ]) {
          await assertFails(db(ALICE).ref().update(setPhoto(ALICE, photo)));
        }
      });

      it('should reject setting or removing the photo without a server updatedAt', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await assertFails(db(ALICE).ref(`${ppPath(ALICE)}/photo`).set(jpeg(100)));
        await assertFails(
          db(ALICE).ref().update({ ...setPhoto(ALICE, jpeg(100)), [`${ppPath(ALICE)}/updatedAt`]: 1 }),
        );
        await assertFails(db(ALICE).ref(`${ppPath(ALICE)}/photo`).remove());
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
      });

      it('should let the owner remove the photo with updatedAt, keeping the name', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, null)));
        assert.equal(await read(`${ppPath(ALICE)}/photo`), null);
        assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
      });

      it('should accept the data URL of a 15 KiB JPEG (Q-DM-4 = B)', async () => {
        await seedUsers();
        await seedPublicProfiles();
        const photo = PREFIX + Buffer.alloc(15360, 0xff).toString('base64');
        assert.equal(photo.length, 20503);
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, photo)));
      });

      it('should accept name and photo as two separate writes, each on its own', async () => {
        await seedUsers();
        await seedPublicProfiles();
        // 1ª gravação: só o nome (W2), sem tocar na foto.
        await assertSucceeds(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
        // 2ª gravação: só a foto (W2f), sem tocar no nome.
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, VALID)));
        assert.equal(await read(`${ppPath(ALICE)}/name`), 'Alice Souza');
        assert.equal(await read(`users/${ALICE.uid}/name`), 'Alice Souza');
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
      });

      it('should save the photo alone when the name write of the same Save was denied', async () => {
        await seedUsers();
        await seedPublicProfiles();
        // O W2 é negado (índice de e-mail de outro uid); o W2f do mesmo toque passa sozinho.
        await seed({ [`userEmails/${emailKey(ALICE.email)}`]: EVE.uid });
        await assertFails(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, VALID)));
        assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
        // Também com o nome inválido (negado pela regra do nome).
        await assertFails(db(ALICE).ref().update(w2(ALICE, ' ')));
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, null)));
      });

      it('should deny a photo-only write while the public profile does not exist yet', async () => {
        await seedUsers();
        await assertFails(db(ALICE).ref().update(setPhoto(ALICE, VALID)));
        await assertSucceeds(db(ALICE).ref().update(w2(ALICE)));
        await assertSucceeds(db(ALICE).ref().update(setPhoto(ALICE, VALID)));
      });

      /** W2f-c (write-sets): cria o perfil público com o nome de `users` e grava a foto. */
      const createWithPhoto = (user: TestUser, name: string, photo: unknown) => ({
        [`${ppPath(user)}/name`]: name,
        ...setPhoto(user, photo),
      });

      it('should create the missing public profile together with the photo (W2f-c)', async () => {
        await seedUsers();
        await assertSucceeds(db(ALICE).ref().update(createWithPhoto(ALICE, ALICE.name, VALID)));
        assert.equal(await read(`${ppPath(ALICE)}/name`), ALICE.name);
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
        // O mesmo mapa passa quando o perfil já existe (listener ainda não carregado).
        await assertSucceeds(db(ALICE).ref().update(createWithPhoto(ALICE, ALICE.name, null)));
      });

      it('should deny W2f-c with a stale name after a concurrent rename, without clobbering it', async () => {
        await seedUsers();
        await seed({ [`users/${ALICE.uid}/name`]: 'Alice Souza' }); // outro aparelho trocou antes
        await assertFails(db(ALICE).ref().update(createWithPhoto(ALICE, ALICE.name, VALID)));
        assert.equal(await read(`users/${ALICE.uid}/name`), 'Alice Souza');
        assert.equal(await read(ppPath(ALICE)), null);
        await assertFails(db(EVE).ref().update(createWithPhoto(ALICE, 'Alice Souza', VALID)));
      });

      it('should keep the saved name when the separate photo write is denied', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await assertSucceeds(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
        await assertFails(db(ALICE).ref().update(setPhoto(ALICE, jpeg(20504))));
        assert.equal(await read(`${ppPath(ALICE)}/name`), 'Alice Souza');
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
      });

      it('should keep the photo when only the name changes (W2 field by field)', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await assertSucceeds(db(ALICE).ref().update(w2(ALICE, 'Alice Souza')));
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
      });

      it('should reject another user or anonymous setting or removing my photo (BR-PRF-004)', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await seedContacts();
        for (const user of [EVE, BOB]) {
          await assertFails(db(user).ref().update(setPhoto(ALICE, jpeg(100))));
          await assertFails(db(user).ref().update(setPhoto(ALICE, null)));
        }
        await assertFails(anonDb().ref().update(setPhoto(ALICE, jpeg(100))));
        assert.equal(await read(`${ppPath(ALICE)}/photo`), VALID);
      });

      it('should show the photo only to the owner, contacts and pending-request parties', async () => {
        await seedUsers();
        await seedPhoto(ALICE);
        await seedContacts();
        for (const user of [ALICE, BOB]) {
          const snap = await assertSucceeds(db(user).ref(ppPath(ALICE)).get());
          assert.equal(snap.child('photo').val(), VALID);
        }
        await assertFails(db(EVE).ref(ppPath(ALICE)).get());
        await assertFails(db(EVE).ref(`${ppPath(ALICE)}/photo`).get());
        await assertFails(anonDb().ref(`${ppPath(ALICE)}/photo`).get());
        await seedRequest(EVE, ALICE);
        await assertSucceeds(db(EVE).ref(`${ppPath(ALICE)}/photo`).get());
        await seedPhoto(EVE);
        await assertSucceeds(db(ALICE).ref(`${ppPath(EVE)}/photo`).get());
        await assertSucceeds(db(ALICE).ref().update(w8(ALICE, BOB)));
        await assertFails(db(BOB).ref(`${ppPath(ALICE)}/photo`).get());
      });
    });

    it('should reject creating the public profile from a deleted account and allow deleting it', async () => {
      await seedUsers();
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w2(ALICE)));
      await assertFails(
        db(ALICE)
          .ref()
          .update({ [`${ppPath(ALICE)}/name`]: ALICE.name, [`${ppPath(ALICE)}/updatedAt`]: NOW }),
      );
      await seed({ [ppPath(ALICE)]: { name: ALICE.name, updatedAt: 1 } });
      await assertSucceeds(db(ALICE).ref(ppPath(ALICE)).remove());
    });
  });

  describe('ler (§3, BR-PRF-005)', () => {
    it('should let the owner read their own public profile', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await canRead(ALICE, ALICE);
    });

    it('should let contacts read each other in both directions', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedContacts();
      await canRead(ALICE, BOB);
      await canRead(BOB, ALICE);
    });

    it('should deny a user without contact or pending request, anonymous users and the root', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedContacts();
      await cannotRead(EVE, ALICE);
      await assertFails(anonDb().ref(ppPath(ALICE)).get());
      await assertFails(db(ALICE).ref('publicProfiles').get());
      await assertFails(anonDb().ref('publicProfiles').get());
    });

    it('should deny reading through a contact entry on one side only', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seed({ [`contacts/${EVE.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
      await cannotRead(EVE, ALICE);
      await cannotRead(ALICE, EVE);
    });

    it('should let both parties of a pending request read each other (sent through W3)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await assertSucceeds(db(ALICE).ref().update(w3(ALICE, BOB)));
      await canRead(ALICE, BOB); // remetente, pelo sentRequests (W3)
      await canRead(BOB, ALICE); // destinatário, pelo contactRequests
      await cannotRead(EVE, ALICE);
      await cannotRead(EVE, BOB);
    });

    it('should keep the read for a 31-day-old pending request (no expiry in phase 2)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedRequest(ALICE, BOB, Date.now() - 31 * DAY);
      await canRead(ALICE, BOB);
      await canRead(BOB, ALICE);
    });

    it('should end the read for both after cancel (W4) and after decline (W5)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedRequest(ALICE, BOB);
      await assertSucceeds(db(ALICE).ref().update(dropRequest(ALICE, BOB)));
      await cannotRead(ALICE, BOB);
      await cannotRead(BOB, ALICE);

      await seedRequest(ALICE, BOB);
      await assertSucceeds(db(BOB).ref().update(dropRequest(ALICE, BOB)));
      await cannotRead(ALICE, BOB);
      await cannotRead(BOB, ALICE);
    });

    it('should keep the read after accepting (W6), now as contacts', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedRequest(ALICE, BOB);
      await assertSucceeds(db(BOB).ref().update(w6(ALICE, BOB)));
      await canRead(ALICE, BOB);
      await canRead(BOB, ALICE);
    });

    it('should end the read for both after removing the contact (W8, BR-PRF-005)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w8(ALICE, BOB)));
      await cannotRead(ALICE, BOB);
      await cannotRead(BOB, ALICE);
    });

    it('should end the read for both after blocking a contact or a pending request (W9)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedContacts();
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, BOB)));
      await cannotRead(ALICE, BOB);
      await cannotRead(BOB, ALICE);

      await seedRequest(EVE, ALICE);
      await assertSucceeds(db(ALICE).ref().update(w9(ALICE, EVE)));
      await cannotRead(ALICE, EVE);
      await cannotRead(EVE, ALICE);
    });

    // STEP-PRF-04 (FR-PRF-004): o que um listener já ligado na tela de perfil
    // aberta por um pedido recebe quando a relação muda.
    const listen = (viewer: TestUser, target: TestUser) => {
      const events: { values: unknown[]; cancelled: Error | null } = { values: [], cancelled: null };
      const query = db(viewer).ref(ppPath(target));
      const done = new Promise<void>(resolve => {
        query.on(
          'value',
          snapshot => {
            events.values.push(snapshot.val());
          },
          (error: Error) => {
            events.cancelled = error;
            resolve();
          },
        );
      });
      return { events, done, stop: () => query.off() };
    };
    const waitFor = async (check: () => boolean) => {
      for (let attempt = 0; attempt < 50 && !check(); attempt += 1) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    };

    it('should cancel a live public profile listener of both parties after decline (W5), cancel (W4) and block (W9) (STEP-PRF-04)', async () => {
      for (const [actor, write] of [
        [BOB, dropRequest(ALICE, BOB)], // W5: Bob recusa
        [ALICE, dropRequest(ALICE, BOB)], // W4: Alice cancela
        [BOB, w9(BOB, ALICE)], // W9: Bob bloqueia pelo pedido recebido
      ] as const) {
        await env.clearDatabase();
        await seedUsers();
        await seedPublicProfiles();
        await seedRequest(ALICE, BOB);
        const recipient = listen(BOB, ALICE);
        const sender = listen(ALICE, BOB);
        await waitFor(() => recipient.events.values.length > 0 && sender.events.values.length > 0);
        assert.equal(recipient.events.values.length, 1);
        assert.equal(sender.events.values.length, 1);

        await assertSucceeds(db(actor).ref().update(write));
        await Promise.all([recipient.done, sender.done]);
        assert.match(String(recipient.events.cancelled), /permission/i);
        assert.match(String(sender.events.cancelled), /permission/i);
        recipient.stop();
        sender.stop();
      }
    });

    it('should keep a live public profile listener of both parties after accept (W6), now as contacts (STEP-PRF-04)', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seedRequest(ALICE, BOB);
      const recipient = listen(BOB, ALICE);
      const sender = listen(ALICE, BOB);
      await waitFor(() => recipient.events.values.length > 0 && sender.events.values.length > 0);

      await assertSucceeds(db(BOB).ref().update(w6(ALICE, BOB)));
      // Mudança do perfil depois do aceite ainda chega aos dois listeners.
      await assertSucceeds(
        db(ALICE).ref().update({
          [`users/${ALICE.uid}/name`]: 'Alice Nova',
          [`${ppPath(ALICE)}/name`]: 'Alice Nova',
          [`${ppPath(ALICE)}/updatedAt`]: NOW,
        }),
      );
      await waitFor(() => recipient.events.values.length > 1);
      assert.equal(recipient.events.cancelled, null);
      assert.equal(sender.events.cancelled, null);
      assert.equal((recipient.events.values.at(-1) as { name: string }).name, 'Alice Nova');
      recipient.stop();
      sender.stop();
    });

    it('should not let a third party read through a request or contact of others', async () => {
      await seedUsers();
      await seedPublicProfiles();
      await seed({ [`users/${CAROL.uid}`]: profile(CAROL) });
      await seedContacts();
      await seedRequest(EVE, BOB);
      // Eve tem pedido com Bob e Bob é contato de Alice: Eve não lê Alice.
      await cannotRead(EVE, ALICE);
      await cannotRead(CAROL, ALICE);
    });
  });
});

// STEP-ATT-01 / DM-12: mensagem de imagem (messages/{c}/{m}.image) + imagem
// completa (attachments/{c}/{m}), gravadas juntas pelo autor (W13, BR-ATT-002,
// BR-ATT-003, BR-ATT-006, BR-ATT-009). Prévia: lastMessageType 'image' e
// lastMessage = legenda ou '' (FR-ATT-003). Só 1:1; grupos na fase 3.
describe('imagens (messages.image + attachments, STEP-ATT-01)', () => {
  const id = chatId(ALICE.uid, BOB.uid);
  const PREFIX = 'data:image/jpeg;base64,';
  /** Data URL JPEG com exatamente `length` caracteres. */
  const jpeg = (length: number) => PREFIX + 'A'.repeat(length - PREFIX.length);
  const THUMB = jpeg(200);
  const FULL = jpeg(2000);

  type ImageOptions = {
    caption?: string;
    thumbnail?: unknown;
    width?: unknown;
    height?: unknown;
    attachment?: unknown;
    preview?: string;
  };

  /** W13 (write-sets): W11 com `type: 'image'`, `image` e o anexo na mesma operação. */
  function w13(sender: TestUser, other: TestUser, messageId: string, options: ImageOptions = {}) {
    const caption = options.caption;
    const changes = w11(sender, other, messageId, options.preview ?? caption ?? '');
    for (const owner of [sender, other]) {
      changes[`conversations/${owner.uid}/${id}/lastMessageType`] = 'image';
    }
    changes[`messages/${id}/${messageId}`] = {
      senderUid: sender.uid,
      type: 'image',
      ...(caption === undefined ? {} : { text: caption }),
      image: {
        thumbnail: 'thumbnail' in options ? options.thumbnail : THUMB,
        width: 'width' in options ? options.width : 1024,
        height: 'height' in options ? options.height : 768,
      },
      createdAt: NOW,
    };
    changes[`attachments/${id}/${messageId}`] = 'attachment' in options ? options.attachment : FULL;
    return changes;
  }

  const without = (changes: Record<string, unknown>, ...paths: string[]) => {
    const copy = { ...changes };
    for (const path of paths) {
      delete copy[path];
    }
    return copy;
  };

  async function ready() {
    await seedUsers();
    await seedContacts();
  }

  /** Mensagem de imagem e anexo já gravados (estado que o STEP-ATT-01 lê). */
  const seedImage = (messageId = 'm1', sender: TestUser = BOB) =>
    seed({
      [`messages/${id}/${messageId}`]: {
        senderUid: sender.uid,
        type: 'image',
        image: { thumbnail: THUMB, width: 640, height: 480 },
        createdAt: 1,
      },
      [`attachments/${id}/${messageId}`]: FULL,
    });

  it('should allow W13 with a caption, mirrored in both previews, and +1 unread', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: 'Praia de domingo' })));
    await env.withSecurityRulesDisabled(async ctx => {
      const summary = (await ctx.database().ref(`conversations/${BOB.uid}/${id}`).get()).val();
      assert.equal(summary.lastMessage, 'Praia de domingo');
      assert.equal(summary.lastMessageType, 'image');
      assert.equal(summary.unreadCount, 1);
    });
  });

  it('should allow W13 without a caption only with lastMessage empty', async () => {
    await ready();
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { preview: 'Foto' })));
    await assertFails(
      db(ALICE).ref().update({ ...w13(ALICE, BOB, 'm1'), [`conversations/${BOB.uid}/${id}/lastMessageType`]: 'text' }),
    );
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1')));
  });

  it('should reject a preview caption different from the message caption', async () => {
    await ready();
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: 'oi', preview: '' })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: 'oi', preview: 'Foto' })));
  });

  it('should accept captions of 1 and 1000 characters and reject empty or 1001', async () => {
    await ready();
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: '' })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: 'x'.repeat(1001) })));
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { caption: 'x', preview: 'x' })));
    await assertSucceeds(
      db(ALICE).ref().update(w13(ALICE, BOB, 'm2', { caption: 'x'.repeat(1000), preview: 'x'.repeat(1000) })),
    );
  });

  it('should reject an image message without the attachment and an attachment without the message (BR-ATT-003)', async () => {
    await ready();
    const full = w13(ALICE, BOB, 'm1');
    await assertFails(db(ALICE).ref().update(without(full, `attachments/${id}/m1`)));
    await assertFails(db(ALICE).ref(`attachments/${id}/m1`).set(FULL));
    // anexo com id diferente do da mensagem
    const otherId = { ...without(full, `attachments/${id}/m1`), [`attachments/${id}/m2`]: FULL };
    await assertFails(db(ALICE).ref().update(otherId));
    // mensagem de imagem sozinha (sem resumos) também exige o anexo
    await assertFails(
      db(ALICE).ref(`messages/${id}/m3`).set({
        senderUid: ALICE.uid,
        type: 'image',
        image: { thumbnail: THUMB, width: 10, height: 10 },
        createdAt: NOW,
      }),
    );
  });

  it('should reject an attachment next to a text message and an image field on a text message', async () => {
    await ready();
    await assertFails(db(ALICE).ref().update({ ...w11(ALICE, BOB, 'm1'), [`attachments/${id}/m1`]: FULL }));
    const textWithImage = w11(ALICE, BOB, 'm2');
    textWithImage[`messages/${id}/m2`] = {
      senderUid: ALICE.uid,
      type: 'text',
      text: 'Oi!',
      image: { thumbnail: THUMB, width: 10, height: 10 },
      createdAt: NOW,
    };
    await assertFails(db(ALICE).ref().update({ ...textWithImage, [`attachments/${id}/m2`]: FULL }));
    await assertFails(db(ALICE).ref().update(textWithImage));
  });

  it('should accept an attachment of 200,000 characters and reject 200,001, other formats or non-strings (BR-ATT-002)', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { attachment: jpeg(200_000) })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm2', { attachment: jpeg(200_001) })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm3', { attachment: 'data:image/png;base64,AAAA' })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm4', { attachment: `${PREFIX}AA AA` })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm5', { attachment: PREFIX })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm6', { attachment: 12345 })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm7', { attachment: { data: FULL } })));
  });

  it('should accept a thumbnail of 6,000 characters and reject 6,001, other formats or a missing one', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { thumbnail: jpeg(6000) })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm2', { thumbnail: jpeg(6001) })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm3', { thumbnail: 'data:image/png;base64,AAAA' })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm4', { thumbnail: `${PREFIX}AA*A` })));
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm5', { thumbnail: null })));
  });

  it('should accept width and height from 1 to 1024 and reject 0, 1025, fractions, strings or missing (BR-ATT-006)', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w13(ALICE, BOB, 'm1', { width: 1, height: 1024 })));
    const invalid: Array<[unknown, unknown]> = [
      [0, 10],
      [1025, 10],
      [12.5, 10],
      ['100', 10],
      [10, 0],
      [10, 1025],
      [10, null],
      [null, 10],
    ];
    let n = 2;
    for (const [width, height] of invalid) {
      await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, `m${n++}`, { width, height })));
    }
  });

  it('should reject extra fields inside image and in the image message', async () => {
    await ready();
    const extraInImage = w13(ALICE, BOB, 'm1');
    const message = extraInImage[`messages/${id}/m1`] as Record<string, Record<string, unknown>>;
    message.image = { ...message.image, url: 'https://example.com/a.jpg' };
    await assertFails(db(ALICE).ref().update(extraInImage));
    const extraInMessage = w13(ALICE, BOB, 'm2');
    (extraInMessage[`messages/${id}/m2`] as Record<string, unknown>).extra = 1;
    await assertFails(db(ALICE).ref().update(extraInMessage));
  });

  it('should reject overwriting or deleting an existing attachment, also by its author', async () => {
    await ready();
    await seedImage('m1', ALICE);
    await assertFails(db(ALICE).ref(`attachments/${id}/m1`).set(jpeg(300)));
    await assertFails(db(ALICE).ref(`attachments/${id}/m1`).remove());
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1')));
    await assertFails(db(BOB).ref(`attachments/${id}/m1`).set(jpeg(300)));
  });

  it('should reject an attachment written by someone other than the message author', async () => {
    await ready();
    // mensagem de Bob sem anexo (dado anômalo): Alice não completa
    await seed({
      [`messages/${id}/m1`]: {
        senderUid: BOB.uid,
        type: 'image',
        image: { thumbnail: THUMB, width: 10, height: 10 },
        createdAt: 1,
      },
    });
    await assertFails(db(ALICE).ref(`attachments/${id}/m1`).set(FULL));
    await assertFails(db(BOB).ref(`attachments/${id}/m1`).set(FULL));
    // nem gravando a mensagem em nome de outro
    await assertFails(db(ALICE).ref().update(w13(BOB, ALICE, 'm2')));
  });

  it('should let both participants read an attachment by id and deny lists, outsiders and anonymous', async () => {
    await ready();
    await seedImage();
    const value = await assertSucceeds(db(ALICE).ref(`attachments/${id}/m1`).get());
    assert.equal(value.val(), FULL);
    await assertSucceeds(db(BOB).ref(`attachments/${id}/m1`).get());
    await assertSucceeds(db(ALICE).ref(`attachments/${id}/missing`).get());
    await assertFails(db(ALICE).ref(`attachments/${id}`).get());
    await assertFails(db(ALICE).ref(`attachments/${id}`).orderByKey().limitToLast(1).get());
    await assertFails(db(ALICE).ref('attachments').get());
    await assertFails(db(EVE).ref(`attachments/${id}/m1`).get());
    await assertFails(anonDb().ref(`attachments/${id}/m1`).get());
    await assertFails(db(ALICE).ref(`attachments/bob_alice/m1`).get());
  });

  it('should return thumbnails, not attachments, in the history page', async () => {
    await ready();
    await seedImage();
    const page = await assertSucceeds(
      db(ALICE).ref(`messages/${id}`).orderByChild('createdAt').limitToLast(50).get(),
    );
    assert.equal(page.child('m1/image/thumbnail').val(), THUMB);
    assert.equal(page.child('m1/image/width').val(), 640);
  });

  it('should reject W13 between non-contacts, with a block in either direction or to a deleted account (BR-ATT-009)', async () => {
    await seedUsers();
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm1')));
    await seedContacts();
    await seed({ [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm2')));
    await seed({ [`blocks/${BOB.uid}/${ALICE.uid}`]: null, [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm3')));
    await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: null, [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(db(ALICE).ref().update(w13(ALICE, BOB, 'm4')));
    await assertFails(db(EVE).ref().update(w13(EVE, BOB, 'm5')));
  });

  it('should keep old images readable in read-only and blocked chats (FR-ATT-006)', async () => {
    await seedUsers();
    await seedImage();
    // ex-contatos (sem contacts)
    await assertSucceeds(db(ALICE).ref(`attachments/${id}/m1`).get());
    await seed({ [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
    await assertSucceeds(db(ALICE).ref(`attachments/${id}/m1`).get());
    await assertSucceeds(db(BOB).ref(`attachments/${id}/m1`).get());
  });

  it('should keep the text send (W11) and its preview rules unchanged', async () => {
    await ready();
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm1', 'Oi!')));
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2', 'Tudo bem?', false)));
    await assertFails(db(ALICE).ref().update(w11(ALICE, BOB, 'm3', '')));
    const emptyPreview = w11(ALICE, BOB, 'm4', 'Oi!', false);
    emptyPreview[`conversations/${BOB.uid}/${id}/lastMessage`] = '';
    await assertFails(db(ALICE).ref().update(emptyPreview));
  });
});

describe('presença e privacidade (presence + privacySettings, STEP-PRS-01)', () => {
  const CONN = '-NconnAlice01';
  const presencePath = `presence/${ALICE.uid}`;
  const privacyPath = (user: TestUser) => `privacySettings/${user.uid}`;
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  /** W26 (ficar online): registra o onDisconnect e depois grava a conexão. */
  async function w26(user: TestUser, database = db(user), connId = CONN) {
    const ref = database.ref(`presence/${user.uid}`);
    await ref.onDisconnect().update({ [`connections/${connId}`]: null, lastSeenAt: NOW });
    await ref.child(`connections/${connId}`).set(true);
  }
  /** W26b (segundo plano, sair da conta): sai da lista e grava o "visto por último". */
  const w26Offline = (user: TestUser, connId = CONN) => ({
    [`presence/${user.uid}/connections/${connId}`]: null,
    [`presence/${user.uid}/lastSeenAt`]: NOW,
  });
  /** W28 (privacidade): sempre o nó inteiro. */
  const w28 = (showPresence: boolean, showReadReceipts = true) => ({
    showPresence,
    showReadReceipts,
    updatedAt: NOW,
  });

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  const seedPresence = () =>
    seed({ [presencePath]: { connections: { [CONN]: true }, lastSeenAt: 1 } });
  const seedPrivacy = (user: TestUser, showPresence: boolean) =>
    seed({ [privacyPath(user)]: { showPresence, showReadReceipts: true, updatedAt: 1 } });

  describe('gravar presence (W26, W26b)', () => {
    it('should let the owner go online with onDisconnect and the connection (W26)', async () => {
      await seedUsers();
      await assertSucceeds(w26(ALICE));
      assert.deepEqual(await read(`${presencePath}/connections`), { [CONN]: true });
    });

    it('should let the owner go offline with the server time (W26b) and keep other connections', async () => {
      await seedUsers();
      await seed({ [presencePath]: { connections: { [CONN]: true, '-NconnPhone2': true } } });
      const startedAt = Date.now();
      await assertSucceeds(db(ALICE).ref().update(w26Offline(ALICE)));
      assert.deepEqual(await read(`${presencePath}/connections`), { '-NconnPhone2': true });
      const lastSeenAt = await read(`${presencePath}/lastSeenAt`);
      assert.equal(typeof lastSeenAt, 'number');
      assert.ok((lastSeenAt as number) >= startedAt - 5000);
    });

    it('should write lastSeenAt at the moment the server runs the onDisconnect', async () => {
      await seedUsers();
      const alice = db(ALICE);
      await w26(ALICE, alice);
      const registeredAt = Date.now();
      await sleep(300);
      alice.goOffline();
      const start = Date.now();
      let value = (await read(presencePath)) as { lastSeenAt?: number; connections?: unknown } | null;
      while (value?.lastSeenAt === undefined && Date.now() - start < 3000) {
        await sleep(50);
        value = (await read(presencePath)) as typeof value;
      }
      assert.equal(value?.connections, undefined);
      assert.ok((value?.lastSeenAt ?? 0) >= registeredAt + 250);
    });

    it('should reject lastSeenAt from the client clock (past, future), text or boolean', async () => {
      await seedUsers();
      const ref = db(ALICE).ref(`${presencePath}/lastSeenAt`);
      // O "agora" do relógio local pode coincidir com o `now` do emulador local
      // no mesmo milissegundo; por isso os casos usam 1 s para trás e 1 min para a frente.
      await assertFails(ref.set(Date.now() - 1000));
      await assertFails(ref.set(Date.now() + 60_000));
      await assertFails(ref.set('agora'));
      await assertFails(ref.set(true));
      await assertFails(
        db(ALICE).ref(presencePath).onDisconnect().update({ lastSeenAt: Date.now() - 60_000 }),
      );
    });

    it('should reject a connection value other than true and a malformed connection id', async () => {
      await seedUsers();
      const connections = db(ALICE).ref(`${presencePath}/connections`);
      await assertFails(connections.child(CONN).set(false));
      await assertFails(connections.child(CONN).set(1));
      await assertFails(connections.child(CONN).set('on'));
      await assertFails(connections.child(CONN).set(NOW));
      await assertFails(connections.child(CONN).set({ at: 1 }));
      await assertFails(connections.child('x'.repeat(41)).set(true));
      await assertFails(connections.child('conn id').set(true));
    });

    it('should reject an extra field in presence', async () => {
      await seedUsers();
      await assertFails(db(ALICE).ref(`${presencePath}/isOnline`).set(true));
      await assertFails(
        db(ALICE).ref(presencePath).set({ connections: { [CONN]: true }, location: 'x' }),
      );
    });

    it('should deny Eve and anonymous writing or removing presence of Alice', async () => {
      await seedUsers();
      await seedPresence();
      await assertFails(db(EVE).ref(`${presencePath}/connections/${CONN}`).set(true));
      await assertFails(db(EVE).ref().update(w26Offline(ALICE)));
      await assertFails(db(EVE).ref(presencePath).remove());
      await assertFails(db(EVE).ref(presencePath).onDisconnect().update({ lastSeenAt: NOW }));
      await assertFails(anonDb().ref(`${presencePath}/connections/${CONN}`).set(true));
    });

    it('should deny a deleted account going online but let it remove its own presence (W30)', async () => {
      await seedUsers();
      await seedPresence();
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref(`${presencePath}/connections/-Nnew`).set(true));
      await assertFails(db(ALICE).ref().update(w26Offline(ALICE)));
      await assertSucceeds(db(ALICE).ref(presencePath).remove());
    });
  });

  describe('ler presence (contatos, privacidade recíproca)', () => {
    it('should let a mutual contact read presence when no privacy node exists (default on)', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      const snapshot = await assertSucceeds(db(BOB).ref(presencePath).get());
      assert.deepEqual(snapshot.val(), { connections: { [CONN]: true }, lastSeenAt: 1 });
    });

    it('should let a mutual contact read presence when both show presence', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      await seedPrivacy(ALICE, true);
      await seedPrivacy(BOB, true);
      await assertSucceeds(db(BOB).ref(presencePath).get());
    });

    it('should deny the contact when the owner hides presence, but the owner still reads it', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      await seedPrivacy(ALICE, false);
      await assertFails(db(BOB).ref(presencePath).get());
      await assertSucceeds(db(ALICE).ref(presencePath).get());
    });

    it('should deny the reader who hides their own presence (reciprocal, BR-PRS-005)', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      await seedPrivacy(BOB, false);
      await assertFails(db(BOB).ref(presencePath).get());
    });

    it('should deny a non-contact, a one-sided contact, a blocked user and anonymous', async () => {
      await seedUsers();
      await seedPresence();
      await assertFails(db(EVE).ref(presencePath).get());
      await seed({
        [`contacts/${EVE.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
      });
      await assertFails(db(EVE).ref(presencePath).get());
      await seed({
        [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
      });
      await assertFails(db(BOB).ref(presencePath).get());
      await assertFails(anonDb().ref(presencePath).get());
    });

    it('should deny reading the presence root', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      await assertFails(db(BOB).ref('presence').get());
    });

    it('should cancel the open presence listener when the owner hides presence (W28)', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      const bob = db(BOB);
      const events: string[] = [];
      bob.ref(presencePath).on(
        'value',
        () => events.push('value'),
        () => events.push('cancel'),
      );
      await sleep(300);
      await assertSucceeds(db(ALICE).ref(privacyPath(ALICE)).set(w28(false)));
      const start = Date.now();
      while (!events.includes('cancel') && Date.now() - start < 3000) {
        await sleep(50);
      }
      assert.deepEqual(events, ['value', 'cancel']);
      bob.ref(presencePath).off();
    });

    it('should cancel the open presence listener when the contact is removed (W8 sides)', async () => {
      await seedUsers();
      await seedContacts();
      await seedPresence();
      const bob = db(BOB);
      const events: string[] = [];
      bob.ref(presencePath).on(
        'value',
        () => events.push('value'),
        () => events.push('cancel'),
      );
      await sleep(300);
      await seed({ [`contacts/${ALICE.uid}/${BOB.uid}`]: null, [`contacts/${BOB.uid}/${ALICE.uid}`]: null });
      const start = Date.now();
      while (!events.includes('cancel') && Date.now() - start < 3000) {
        await sleep(50);
      }
      assert.deepEqual(events, ['value', 'cancel']);
      bob.ref(presencePath).off();
    });
  });

  describe('privacySettings (W28)', () => {
    it('should let the owner save the whole node with the server time and change it again', async () => {
      await seedUsers();
      await assertSucceeds(db(ALICE).ref(privacyPath(ALICE)).set(w28(false)));
      assert.equal(await read(`${privacyPath(ALICE)}/showPresence`), false);
      assert.equal(typeof (await read(`${privacyPath(ALICE)}/updatedAt`)), 'number');
      await assertSucceeds(db(ALICE).ref(privacyPath(ALICE)).set(w28(true)));
      assert.equal(await read(`${privacyPath(ALICE)}/showPresence`), true);
    });

    it('should reject the first save without both switches or without updatedAt', async () => {
      await seedUsers();
      const ref = db(ALICE).ref(privacyPath(ALICE));
      await assertFails(ref.set({ showPresence: false, updatedAt: NOW }));
      await assertFails(ref.set({ showPresence: false, showReadReceipts: true }));
    });

    it('should reject a change that does not renew updatedAt with the server time', async () => {
      await seedUsers();
      await seedPrivacy(ALICE, true);
      const ref = db(ALICE).ref(privacyPath(ALICE));
      await assertFails(ref.update({ showPresence: false }));
      await assertFails(ref.update({ showPresence: false, updatedAt: Date.now() - 1000 }));
      await assertFails(ref.update({ showPresence: false, updatedAt: 1 }));
      await assertSucceeds(ref.update({ showPresence: false, updatedAt: NOW }));
    });

    it('should reject non-boolean switches and extra fields', async () => {
      await seedUsers();
      const ref = db(ALICE).ref(privacyPath(ALICE));
      await assertFails(ref.set({ ...w28(true), showPresence: 'false' }));
      await assertFails(ref.set({ ...w28(true), showPresence: 0 }));
      await assertFails(ref.set({ ...w28(true), showReadReceipts: 'yes' }));
      await assertFails(ref.set({ ...w28(true), showTyping: false }));
    });

    it('should deny Eve and anonymous writing the settings of Alice', async () => {
      await seedUsers();
      await seedPrivacy(ALICE, true);
      await assertFails(db(EVE).ref(privacyPath(ALICE)).set(w28(false)));
      await assertFails(db(EVE).ref(privacyPath(ALICE)).remove());
      await assertFails(anonDb().ref(privacyPath(ALICE)).set(w28(false)));
    });

    it('should deny a deleted account saving settings but let it remove them (W30)', async () => {
      await seedUsers();
      await seedPrivacy(ALICE, true);
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref(privacyPath(ALICE)).set(w28(false)));
      await assertSucceeds(db(ALICE).ref(privacyPath(ALICE)).remove());
    });

    it('should let the owner and mutual contacts read, and deny everyone else', async () => {
      await seedUsers();
      await seedContacts();
      await seedPrivacy(ALICE, false);
      await assertSucceeds(db(ALICE).ref(privacyPath(ALICE)).get());
      await assertSucceeds(db(BOB).ref(privacyPath(ALICE)).get());
      await assertFails(db(EVE).ref(privacyPath(ALICE)).get());
      await seed({
        [`contacts/${EVE.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
      });
      await assertFails(db(EVE).ref(privacyPath(ALICE)).get());
      await assertFails(anonDb().ref(privacyPath(ALICE)).get());
      await assertFails(db(BOB).ref('privacySettings').get());
    });
  });
});

describe('apagar para mim (hiddenMessages + hiddenLastMessageId, STEP-MSG-01)', () => {
  const c = chatId(ALICE.uid, BOB.uid);
  const hidden = (user: TestUser, messageId: string, chat = c) =>
    `hiddenMessages/${user.uid}/${chat}/${messageId}`;
  const aliceSummary = `conversations/${ALICE.uid}/${c}`;
  const bobSummary = `conversations/${BOB.uid}/${c}`;

  /** W16: sempre a entrada; a marca no resumo só quando m é a última do resumo. */
  const w16 = (user: TestUser, messageId: string, isLast: boolean, chat = c) => ({
    [hidden(user, messageId, chat)]: true,
    ...(isLast ? { [`conversations/${user.uid}/${chat}/hiddenLastMessageId`]: messageId } : {}),
  });

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  const summary = (lastMessageId: string, text: string) => ({
    lastMessageId,
    lastMessage: text,
    lastMessageType: 'text',
    lastSenderUid: BOB.uid,
    updatedAt: 2,
    unreadCount: 0,
  });

  /** Conversa Alice–Bob com m0 (antiga) e m1 ("ok", a última), as duas de Bob. */
  async function seedChat() {
    await seedUsers();
    await seedContacts();
    await seed({
      [`messages/${c}/m0`]: { senderUid: BOB.uid, type: 'text', text: 'oi', createdAt: 1 },
      [`messages/${c}/m1`]: { senderUid: BOB.uid, type: 'text', text: 'ok', createdAt: 2 },
      [aliceSummary]: summary('m1', 'ok'),
      [bobSummary]: summary('m1', 'ok'),
    });
  }

  describe('gravar (W16)', () => {
    it('should hide the last message with the mark in my summary in one update', async () => {
      await seedChat();
      await assertSucceeds(db(ALICE).ref().update(w16(ALICE, 'm1', true)));
      assert.equal(await read(hidden(ALICE, 'm1')), true);
      assert.equal(await read(`${aliceSummary}/hiddenLastMessageId`), 'm1');
      assert.equal(await read(`${aliceSummary}/unreadCount`), 0);
      assert.equal(await read(`${bobSummary}/hiddenLastMessageId`), null);
    });

    it('should hide an older message without touching the summary', async () => {
      await seedChat();
      await assertSucceeds(db(ALICE).ref().update(w16(ALICE, 'm0', false)));
      assert.equal(await read(hidden(ALICE, 'm0')), true);
      assert.equal(await read(`${aliceSummary}/hiddenLastMessageId`), null);
    });

    it('should reject a value other than true', async () => {
      await seedChat();
      for (const value of [false, 1, 'true', { at: 1 }]) {
        await assertFails(db(ALICE).ref(hidden(ALICE, 'm1')).set(value));
      }
    });

    it('should reject hiding a message that does not exist or a chat that is not mine', async () => {
      await seedChat();
      const other = chatId(BOB.uid, EVE.uid);
      await seed({ [`messages/${other}/x1`]: { senderUid: BOB.uid, type: 'text', text: 'a', createdAt: 1 } });
      await assertFails(db(ALICE).ref(hidden(ALICE, 'nope')).set(true));
      await assertFails(db(ALICE).ref(hidden(ALICE, 'x1', other)).set(true));
      await assertFails(db(ALICE).ref(`hiddenMessages/${ALICE.uid}/groupid/m1`).set(true));
    });

    it('should reject writing a whole chat branch at once (one path per message)', async () => {
      await seedChat();
      await assertFails(db(ALICE).ref(`hiddenMessages/${ALICE.uid}/${c}`).set({ m0: true, m1: true }));
    });

    it('should keep each entry permanent: no rewrite and no single delete', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm0')]: true, [hidden(ALICE, 'm1')]: true });
      await assertFails(db(ALICE).ref(hidden(ALICE, 'm1')).set(true));
      await assertFails(db(ALICE).ref(hidden(ALICE, 'm1')).remove());
    });

    it('should still let the owner hide in a read-only conversation (contact removed or blocked)', async () => {
      await seedChat();
      await seed({
        [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
        [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
        [`blocks/${ALICE.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
      });
      await assertSucceeds(db(ALICE).ref().update(w16(ALICE, 'm1', true)));
    });

    it('should deny undoing the only hidden entry (entry, chat branch or whole node) outside W30', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true });
      await assertFails(db(ALICE).ref(hidden(ALICE, 'm1')).remove());
      await assertFails(db(ALICE).ref(`hiddenMessages/${ALICE.uid}/${c}`).remove());
      await assertFails(db(ALICE).ref(`hiddenMessages/${ALICE.uid}`).remove());
      await assertFails(db(ALICE).ref().update({ [hidden(ALICE, 'm1')]: null }));
      assert.equal(await read(hidden(ALICE, 'm1')), true);
    });

    it('should let the deleted account (marker in the new state) remove the whole node with one entry (W30)', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true, [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertSucceeds(db(ALICE).ref(`hiddenMessages/${ALICE.uid}`).remove());
      assert.equal(await read(`hiddenMessages/${ALICE.uid}`), null);
    });

    it('should deny Eve and anonymous writing hidden entries of Alice', async () => {
      await seedChat();
      await assertFails(db(EVE).ref(hidden(ALICE, 'm1')).set(true));
      await assertFails(db(EVE).ref(`hiddenMessages/${ALICE.uid}`).remove());
      await assertFails(anonDb().ref(hidden(ALICE, 'm1')).set(true));
    });

    it('should deny a deleted account hiding but let it remove all its entries (W30)', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm0')]: true, [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref(hidden(ALICE, 'm1')).set(true));
      await assertFails(db(ALICE).ref().update(w16(ALICE, 'm1', true)));
      await assertSucceeds(db(ALICE).ref(`hiddenMessages/${ALICE.uid}`).remove());
    });
  });

  describe('ler', () => {
    it('should let the owner read hidden entries of one chat and deny everyone else', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true });
      const snapshot = await assertSucceeds(db(ALICE).ref(`hiddenMessages/${ALICE.uid}/${c}`).get());
      assert.deepEqual(snapshot.val(), { m1: true });
      await assertFails(db(BOB).ref(`hiddenMessages/${ALICE.uid}/${c}`).get());
      await assertFails(db(EVE).ref(`hiddenMessages/${ALICE.uid}`).get());
      await assertFails(anonDb().ref(`hiddenMessages/${ALICE.uid}`).get());
      await assertFails(db(ALICE).ref('hiddenMessages').get());
    });
  });

  describe('marca no resumo (hiddenLastMessageId, BR-MSG-009)', () => {
    it('should reject the mark without the hidden entry in the same or a previous write', async () => {
      await seedChat();
      await assertFails(db(ALICE).ref(`${aliceSummary}/hiddenLastMessageId`).set('m1'));
      await seed({ [hidden(ALICE, 'm0')]: true });
      await assertFails(db(ALICE).ref(`${aliceSummary}/hiddenLastMessageId`).set('m1'));
      await assertSucceeds(db(ALICE).ref(`${aliceSummary}/hiddenLastMessageId`).set('m0'));
    });

    it('should reject a mark that is not a valid message id', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true });
      for (const value of [1, true, '', 'a b', 'x'.repeat(41)]) {
        await assertFails(db(ALICE).ref(`${aliceSummary}/hiddenLastMessageId`).set(value));
      }
    });

    it('should keep the mark owner-only: Bob cannot set, change or clear it', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true, [hidden(ALICE, 'm0')]: true });
      await assertFails(db(BOB).ref(`${aliceSummary}/hiddenLastMessageId`).set('m1'));
      await seed({ [`${aliceSummary}/hiddenLastMessageId`]: 'm1' });
      await assertFails(db(BOB).ref(`${aliceSummary}/hiddenLastMessageId`).set('m0'));
      await assertFails(db(BOB).ref(`${aliceSummary}/hiddenLastMessageId`).remove());
    });

    it('should keep the mark when a new message arrives (W11) so the new preview shows', async () => {
      await seedChat();
      await assertSucceeds(db(ALICE).ref().update(w16(ALICE, 'm1', true)));
      await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2', 'oi', false)));
      assert.equal(await read(`${aliceSummary}/lastMessageId`), 'm2');
      assert.equal(await read(`${aliceSummary}/hiddenLastMessageId`), 'm1');
      assert.equal(await read(`${aliceSummary}/lastMessage`), 'oi');
    });

    it('should let the owner of the summary send a message with the mark kept (W11 by Alice)', async () => {
      await seedChat();
      await assertSucceeds(db(ALICE).ref().update(w16(ALICE, 'm1', true)));
      await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'tchau', false)));
      assert.equal(await read(`${aliceSummary}/lastMessageId`), 'm2');
    });

    it('should deny the mark for a deleted account', async () => {
      await seedChat();
      await seed({ [hidden(ALICE, 'm1')]: true, [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref(`${aliceSummary}/hiddenLastMessageId`).set('m1'));
    });
  });
});

describe('arquivar e desarquivar (archivedAt, W18/W19, STEP-MSG-04, D-MSG-1)', () => {
  const c = chatId(ALICE.uid, BOB.uid);
  const bobSummary = `conversations/${BOB.uid}/${c}`;
  const archived = `${bobSummary}/archivedAt`;

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  /** Bob tem a conversa com Alice; última mensagem m1 de Alice, 2 não lidas. */
  async function seedChat(extra: Record<string, unknown> = {}) {
    await seedUsers();
    await seedContacts();
    const summary = {
      lastMessageId: 'm1',
      lastMessage: 'oi',
      lastMessageType: 'text',
      lastSenderUid: ALICE.uid,
      updatedAt: 2,
      unreadCount: 2,
    };
    await seed({
      [`messages/${c}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: 2 },
      [bobSummary]: { ...summary, ...extra },
      [`conversations/${ALICE.uid}/${c}`]: { ...summary, unreadCount: 0 },
    });
  }

  it('should archive with the server time, keeping preview and unread count (W18)', async () => {
    await seedChat();
    await assertSucceeds(db(BOB).ref(archived).set(NOW));
    const value = (await read(bobSummary)) as { archivedAt: number; unreadCount: number };
    assert.equal(typeof value.archivedAt, 'number');
    assert.equal(value.unreadCount, 2);
  });

  it('should unarchive and undo ("Desfazer") by removing archivedAt, and archive again later', async () => {
    await seedChat({ archivedAt: 5 });
    await assertSucceeds(db(BOB).ref(archived).remove());
    assert.equal(await read(archived), null);
    await assertSucceeds(db(BOB).ref(archived).set(NOW));
    await assertSucceeds(db(BOB).ref(archived).set(NOW));
  });

  it('should reject archivedAt from the client clock or of the wrong type', async () => {
    await seedChat();
    for (const value of [Date.now() - 1000, Date.now() + 60_000, 1, '1', true]) {
      await assertFails(db(BOB).ref(archived).set(value));
    }
  });

  it('should reject archiving a conversation that has no summary', async () => {
    await seedUsers();
    await assertFails(db(BOB).ref(archived).set(NOW));
  });

  it('should let the owner archive a read-only or blocked conversation', async () => {
    await seedChat();
    await seed({
      [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
      [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
      [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    });
    await assertSucceeds(db(BOB).ref(archived).set(NOW));
  });

  it('should deny the other participant, Eve and anonymous archiving or unarchiving', async () => {
    await seedChat();
    await assertFails(db(ALICE).ref(archived).set(NOW));
    await assertFails(db(EVE).ref(archived).set(NOW));
    await assertFails(anonDb().ref(archived).set(NOW));
    await seed({ [archived]: 5 });
    await assertFails(db(ALICE).ref(archived).remove());
    await assertFails(db(EVE).ref(archived).remove());
  });

  it('should keep the conversation archived when a message arrives (D-MSG-1: archivedAt untouched)', async () => {
    await seedChat({ archivedAt: 5 });
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm2', 'voltei', false)));
    const value = (await read(bobSummary)) as { archivedAt: number; unreadCount: number };
    assert.equal(value.archivedAt, 5);
    assert.equal(value.unreadCount, 3);
  });

  it('should keep the conversation archived when the owner sends a message (D-MSG-1)', async () => {
    await seedChat({ archivedAt: 5 });
    await assertSucceeds(db(BOB).ref().update(w11(BOB, ALICE, 'm2', 'eu', false)));
    assert.equal(await read(archived), 5);
  });

  it('should clear the conversation and unarchive it in the same update (W19, Q-MSG-10 = A)', async () => {
    await seedChat({ archivedAt: 5 });
    await assertSucceeds(
      db(BOB).ref().update({
        [`${bobSummary}/clearedAt`]: NOW,
        [`${bobSummary}/unreadCount`]: 0,
        [archived]: null,
      }),
    );
    assert.equal(await read(archived), null);
    assert.equal(typeof (await read(`${bobSummary}/clearedAt`)), 'number');
    await assertFails(
      db(ALICE).ref().update({ [`${bobSummary}/clearedAt`]: NOW, [archived]: null }),
    );
  });

  it('should deny the sender clearing or moving archivedAt of the other summary with a message', async () => {
    await seedChat({ archivedAt: 5 });
    const base = w11(ALICE, BOB, 'm2', 'voltei', false);
    await assertFails(db(ALICE).ref().update({ ...base, [archived]: null }));
    await assertFails(db(ALICE).ref().update({ ...base, [archived]: NOW }));
  });

  it('should deny a deleted account archiving or unarchiving', async () => {
    await seedChat({ archivedAt: 5 });
    await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(db(BOB).ref(archived).remove());
    await assertFails(db(BOB).ref(archived).set(NOW));
  });
});

describe('apagar conversa (clearedAt, W19, STEP-MSG-05)', () => {
  const c = chatId(ALICE.uid, BOB.uid);
  const bobSummary = `conversations/${BOB.uid}/${c}`;
  const cleared = `${bobSummary}/clearedAt`;

  /** W19 exatamente como o app grava (Q-MSG-10 = A: sempre com archivedAt = null). */
  const w19 = (summary = bobSummary) => ({
    [`${summary}/clearedAt`]: NOW,
    [`${summary}/unreadCount`]: 0,
    [`${summary}/archivedAt`]: null,
  });

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  /** Bob tem a conversa com Alice: m1 (createdAt 2) e m2 (createdAt 4), 2 não lidas. */
  async function seedChat(extra: Record<string, unknown> = {}) {
    await seedUsers();
    await seedContacts();
    const summary = {
      lastMessageId: 'm2',
      lastMessage: 'tudo bem?',
      lastMessageType: 'text',
      lastSenderUid: ALICE.uid,
      updatedAt: 4,
      unreadCount: 2,
    };
    await seed({
      [`messages/${c}/m1`]: { senderUid: ALICE.uid, type: 'text', text: 'oi', createdAt: 2 },
      [`messages/${c}/m2`]: { senderUid: ALICE.uid, type: 'text', text: 'tudo bem?', createdAt: 4 },
      [bobSummary]: { ...summary, ...extra },
      [`conversations/${ALICE.uid}/${c}`]: { ...summary, unreadCount: 0 },
    });
  }

  it('should clear a non-archived conversation with the server time and zero the unread count', async () => {
    await seedChat();
    await assertSucceeds(db(BOB).ref().update(w19()));
    const value = (await read(bobSummary)) as { clearedAt: number; unreadCount: number; lastMessageId: string };
    assert.equal(typeof value.clearedAt, 'number');
    assert.equal(value.unreadCount, 0);
    assert.equal(value.lastMessageId, 'm2');
  });

  it('should let the owner clear again later (new server time replaces the old clearedAt)', async () => {
    await seedChat({ clearedAt: 3 });
    await assertSucceeds(db(BOB).ref().update(w19()));
    assert.ok(((await read(cleared)) as number) > 3);
  });

  it('should reject clearedAt from the client clock or of the wrong type', async () => {
    await seedChat({ clearedAt: 3 });
    for (const value of [Date.now() - 1000, Date.now() + 60_000, 1, '1', true]) {
      await assertFails(db(BOB).ref().update({ ...w19(), [cleared]: value }));
    }
    // remover clearedAt é aceito só para o dono (.validate não roda em remoção): só reexibe o
    // próprio histórico; o app nunca faz isso. O outro participante não consegue.
    await assertFails(db(ALICE).ref(cleared).remove());
    await assertSucceeds(db(BOB).ref(cleared).remove());
  });

  it('should reject a W19 with a non-zero unread count', async () => {
    await seedChat();
    await assertFails(db(BOB).ref().update({ ...w19(), [`${bobSummary}/unreadCount`]: 1 }));
  });

  it('should reject clearing a conversation that has no summary', async () => {
    await seedUsers();
    await assertFails(db(BOB).ref().update(w19()));
  });

  it('should let the owner clear a read-only or blocked conversation', async () => {
    await seedChat({ archivedAt: 5 });
    await seed({
      [`contacts/${ALICE.uid}/${BOB.uid}`]: null,
      [`contacts/${BOB.uid}/${ALICE.uid}`]: null,
      [`blocks/${BOB.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
    });
    await assertSucceeds(db(BOB).ref().update(w19()));
    assert.equal(await read(`${bobSummary}/archivedAt`), null);
  });

  it('should deny the other participant, Eve, anonymous and a deleted account clearing', async () => {
    await seedChat();
    await assertFails(db(ALICE).ref().update(w19()));
    await assertFails(db(ALICE).ref(cleared).set(NOW));
    await assertFails(db(EVE).ref().update(w19()));
    await assertFails(anonDb().ref().update(w19()));
    await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(db(BOB).ref().update(w19()));
  });

  it('should keep clearedAt when a new message arrives, so only new messages show (BR-MSG-005)', async () => {
    await seedChat();
    await assertSucceeds(db(BOB).ref().update(w19()));
    const clearedAt = (await read(cleared)) as number;
    await assertSucceeds(db(ALICE).ref().update(w11(ALICE, BOB, 'm3', 'voltei', false)));
    const value = (await read(bobSummary)) as { clearedAt: number; unreadCount: number; updatedAt: number };
    assert.equal(value.clearedAt, clearedAt);
    assert.equal(value.unreadCount, 1);
    assert.ok(value.updatedAt >= clearedAt);
  });

  it('should allow the 1:1 queries starting after clearedAt (open and "carregar mais antigas")', async () => {
    await seedChat({ clearedAt: 3 });
    const base = () => db(BOB).ref(`messages/${c}`).orderByChild('createdAt').startAt(3 + 1);
    const open = await assertSucceeds(base().limitToLast(50).get());
    assert.deepEqual(Object.keys(open.val() ?? {}), ['m2']);
    const older = await assertSucceeds(base().endAt(4, 'm2').limitToLast(51).get());
    assert.deepEqual(Object.keys(older.val() ?? {}), ['m2']);
    await assertFails(base().get());
    await assertFails(db(EVE).ref(`messages/${c}`).orderByChild('createdAt').startAt(4).limitToLast(50).get());
  });
});

describe('grupos (chats, chatMembers, ramo de grupo, STEP-GRP-03)', () => {
  // Personagens do rules-tests §9.1: Alice (admin, criadora), Bob e Carol (membros,
  // não são contatos entre si), Dan (contato de Alice, fora do grupo), Eve (sem relação).
  const CAROL = { uid: 'carol', email: 'carol@example.com', name: 'Carol' };
  const DAN = { uid: 'dan', email: 'dan@example.com', name: 'Dan' };
  /** `push().key` com `_` → `-`: 20 caracteres, sem `_` (newGroupId, G2). */
  const G = 'G0123456789abcdefghi';
  const GROUP_NAME = 'Projeto';
  const PREFIX = 'data:image/jpeg;base64,';
  const THUMB = PREFIX + 'A'.repeat(200);
  const FULL = PREFIX + 'A'.repeat(2000);

  type MemberSeed = { joinedAt?: number; leftAt?: number; role?: 'admin' | 'member'; name?: string };

  const member = (path: string) => `chatMembers/${G}/${path}`;
  const summaryOf = (user: TestUser) => `conversations/${user.uid}/${G}`;

  async function read(path: string): Promise<unknown> {
    let value: unknown;
    await env.withSecurityRulesDisabled(async ctx => {
      value = (await ctx.database().ref(path).get()).val();
    });
    return value;
  }

  const contactPair = (a: TestUser, b: TestUser) => ({
    [`contacts/${a.uid}/${b.uid}`]: { name: b.name, email: b.email, createdAt: 1 },
    [`contacts/${b.uid}/${a.uid}`]: { name: a.name, email: a.email, createdAt: 1 },
  });

  /** Perfis de todos e contatos Alice–Bob, Alice–Carol e Alice–Dan (nos dois lados). */
  async function seedPeople() {
    await seedUsers();
    await seed({
      [`users/${CAROL.uid}`]: profile(CAROL),
      [`users/${DAN.uid}`]: profile(DAN),
      ...contactPair(ALICE, BOB),
      ...contactPair(ALICE, CAROL),
      ...contactPair(ALICE, DAN),
    });
  }

  /** Prévia P(m) nos campos separados (write-sets). */
  const preview = (owner: TestUser, messageId: string, sender: TestUser, type = 'system', text = '') => ({
    [`${summaryOf(owner)}/lastMessageId`]: messageId,
    [`${summaryOf(owner)}/lastMessage`]: text,
    [`${summaryOf(owner)}/lastMessageType`]: type,
    [`${summaryOf(owner)}/lastSenderUid`]: sender.uid,
    [`${summaryOf(owner)}/updatedAt`]: NOW,
  });

  /** Prévia P(m) para quem faz a ação e P(m) + INC para os outros ativos. */
  const previews = (actor: TestUser, others: readonly TestUser[], messageId: string, type = 'system', text = '') => {
    const changes: Record<string, unknown> = preview(actor, messageId, actor, type, text);
    for (const other of others) {
      Object.assign(changes, preview(other, messageId, actor, type, text));
      changes[`${summaryOf(other)}/unreadCount`] = INC;
    }
    return changes;
  };

  const systemMessage = (sender: TestUser, event: string, extra: Record<string, unknown> = {}) => ({
    senderUid: sender.uid,
    type: 'system',
    event,
    createdAt: NOW,
    ...extra,
  });

  /** W20 — criar grupo (mapa exato de write-sets). */
  function w20(admin: TestUser, members: readonly TestUser[], g = G, name = GROUP_NAME): Record<string, unknown> {
    const summary = (unreadCount: number) => ({
      lastMessageId: 'm0',
      lastMessage: '',
      lastMessageType: 'system',
      lastSenderUid: admin.uid,
      updatedAt: NOW,
      unreadCount,
      name,
    });
    const changes: Record<string, unknown> = {
      [`chats/${g}`]: { name, createdAt: NOW, createdBy: admin.uid },
      [`chatMembers/${g}/${admin.uid}`]: { role: 'admin', joinedAt: NOW, name: admin.name },
      [`messages/${g}/m0`]: systemMessage(admin, 'groupCreated'),
      [`conversations/${admin.uid}/${g}`]: summary(0),
    };
    for (const added of members) {
      changes[`chatMembers/${g}/${added.uid}`] = { role: 'member', joinedAt: NOW, name: added.name };
      changes[`conversations/${added.uid}/${g}`] = summary(1);
    }
    return changes;
  }

  /** W12 — texto no grupo para os ativos `others`. */
  const w12 = (sender: TestUser, others: readonly TestUser[], messageId = 'm9', text = 'Oi, grupo') => ({
    [`messages/${G}/${messageId}`]: { senderUid: sender.uid, type: 'text', text, createdAt: NOW },
    ...previews(sender, others, messageId, 'text', text),
    [`${summaryOf(sender)}/unreadCount`]: 0,
  });

  /** W13 em grupo — o mapa do W12 com imagem e anexo. */
  const w13g = (sender: TestUser, others: readonly TestUser[], messageId = 'm9') => ({
    [`messages/${G}/${messageId}`]: {
      senderUid: sender.uid,
      type: 'image',
      image: { thumbnail: THUMB, width: 640, height: 480 },
      createdAt: NOW,
    },
    [`attachments/${G}/${messageId}`]: FULL,
    ...previews(sender, others, messageId, 'image', ''),
    [`${summaryOf(sender)}/unreadCount`]: 0,
  });

  /** W21 — adicionar `added` (nó inteiro: também readmissão). */
  const w21 = (admin: TestUser, added: TestUser, others: readonly TestUser[], messageId = 'm9') => ({
    [member(added.uid)]: { role: 'member', joinedAt: NOW, name: added.name },
    [`messages/${G}/${messageId}`]: systemMessage(admin, 'memberAdded', { targetUid: added.uid }),
    ...previews(admin, [...others, added], messageId),
    [`${summaryOf(added)}/name`]: GROUP_NAME,
  });

  /** W22 — remover `removed`; a última prévia vai também para ele. */
  const w22 = (admin: TestUser, removed: TestUser, others: readonly TestUser[], messageId = 'm9') => ({
    [member(`${removed.uid}/leftAt`)]: NOW,
    [`messages/${G}/${messageId}`]: systemMessage(admin, 'memberRemoved', { targetUid: removed.uid }),
    ...previews(admin, [...others, removed], messageId),
  });

  /** W23 — sair; `promote` quando sou o último admin. */
  const w23 = (leaving: TestUser, others: readonly TestUser[], promote?: TestUser, messageId = 'm9') => ({
    [member(`${leaving.uid}/leftAt`)]: NOW,
    ...(promote === undefined ? {} : { [member(`${promote.uid}/role`)]: 'admin' }),
    [`messages/${G}/${messageId}`]: systemMessage(leaving, 'memberLeft', { targetUid: leaving.uid }),
    ...previews(leaving, others, messageId),
  });

  /** W24 — renomear (nome em `chats`, na mensagem e em todos os resumos ativos). */
  const w24 = (admin: TestUser, others: readonly TestUser[], name: string, messageId = 'm9') => {
    const changes: Record<string, unknown> = {
      [`chats/${G}/name`]: name,
      [`messages/${G}/${messageId}`]: systemMessage(admin, 'groupRenamed', { name }),
      ...previews(admin, others, messageId),
    };
    for (const owner of [admin, ...others]) {
      changes[`${summaryOf(owner)}/name`] = name;
    }
    return changes;
  };

  /** W25 — promover `promoted`. */
  const w25 = (admin: TestUser, promoted: TestUser, others: readonly TestUser[], messageId = 'm9') => ({
    [member(`${promoted.uid}/role`)]: 'admin',
    [`messages/${G}/${messageId}`]: systemMessage(admin, 'adminPromoted', { targetUid: promoted.uid }),
    ...previews(admin, others, messageId),
  });

  const storedSummary = (lastMessageId: string, lastSenderUid: string, updatedAt: number, extra: Record<string, unknown> = {}) => ({
    lastMessageId,
    lastMessage: '',
    lastMessageType: 'system',
    lastSenderUid,
    updatedAt,
    unreadCount: 0,
    name: GROUP_NAME,
    ...extra,
  });

  /**
   * Grupo já existente (regras desligadas): criado por Alice em 100, com as
   * entradas pedidas. Mensagens: m1 (`groupCreated`, 100), m2 (Bob, 200), m3
   * (Carol, 300). Cada membro com entrada tem um resumo apontando para m3.
   */
  async function seedGroup(members: Record<string, MemberSeed> = {}) {
    await seedPeople();
    const entries: Record<string, MemberSeed> = {
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
      ...members,
    };
    const data: Record<string, unknown> = {
      [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
      [`messages/${G}/m1`]: { senderUid: ALICE.uid, type: 'system', event: 'groupCreated', createdAt: 100 },
      [`messages/${G}/m2`]: { senderUid: BOB.uid, type: 'text', text: 'oi', createdAt: 200 },
      [`messages/${G}/m3`]: { senderUid: CAROL.uid, type: 'text', text: 'tudo bem?', createdAt: 300 },
    };
    for (const [uid, entry] of Object.entries(entries)) {
      data[member(uid)] = {
        role: entry.role ?? 'member',
        joinedAt: entry.joinedAt ?? 100,
        ...(entry.leftAt === undefined ? {} : { leftAt: entry.leftAt }),
        ...(entry.name === undefined ? {} : { name: entry.name }),
      };
      data[`conversations/${uid}/${G}`] = {
        ...storedSummary('m3', CAROL.uid, 300),
        lastMessage: 'tudo bem?',
        lastMessageType: 'text',
      };
    }
    await seed(data);
  }

  const groupQuery = (user: TestUser, startAt: number, options: { endAt?: number; limit?: number } = {}) => {
    let built = db(user).ref(`messages/${G}`).orderByChild('createdAt').startAt(startAt);
    if (options.endAt !== undefined) {
      built = built.endAt(options.endAt);
    }
    return built.limitToLast(options.limit ?? 50);
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  /** Abre um listener e devolve os eventos ('value'/'cancel') até agora. */
  function listen(target: ReturnType<ReturnType<typeof db>['ref']> | ReturnType<typeof groupQuery>) {
    const events: string[] = [];
    target.on(
      'value',
      () => events.push('value'),
      () => events.push('cancel'),
    );
    return {
      events,
      async waitForCancel() {
        const start = Date.now();
        while (!events.includes('cancel') && Date.now() - start < 3000) {
          await sleep(50);
        }
        target.off();
      },
    };
  }

  /** Ids de mensagens recebidos por um listener de consulta (sem esperar cancelamento). */
  function listenKeys(target: ReturnType<typeof groupQuery>) {
    const keys: string[] = [];
    target.on(
      'value',
      snapshot => keys.push(...Object.keys(snapshot.val() ?? {})),
      () => keys.push('cancel'),
    );
    return { keys, stop: () => target.off() };
  }

  describe('criar (W20) e chats', () => {
    it('should allow W20 by Alice with Bob and Carol: chat, 3 entries, groupCreated and 3 summaries', async () => {
      await seedPeople();
      await assertSucceeds(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL])));
      assert.equal(await read(`conversations/${ALICE.uid}/${G}/unreadCount`), 0);
      assert.equal(await read(`conversations/${BOB.uid}/${G}/unreadCount`), 1);
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/name`), GROUP_NAME);
      assert.equal(await read(member(`${ALICE.uid}/role`)), 'admin');
    });

    it('should reject a group id with "_", with 19 or 21 characters, or with a symbol or a space ("." is refused by the SDK)', async () => {
      await seedPeople();
      for (const g of ['G0123456789abcdefg_i', 'G0123456789abcdefgh', 'G0123456789abcdefghij', 'G0123456789abcdefgh!', 'G0123456789abcdefgh ']) {
        await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL], g)));
      }
    });

    it('should reject createdBy of someone else, the creator as member and a missing creator entry', async () => {
      await seedPeople();
      await assertFails(
        db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [`chats/${G}`]: { name: GROUP_NAME, createdAt: NOW, createdBy: BOB.uid } }),
      );
      await assertFails(
        db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [member(ALICE.uid)]: { role: 'member', joinedAt: NOW, name: ALICE.name } }),
      );
      const withoutCreator = w20(ALICE, [BOB, CAROL]);
      delete withoutCreator[member(ALICE.uid)];
      await assertFails(db(ALICE).ref().update(withoutCreator));
    });

    it('should reject a member who is not a contact, a one-sided contact, a block in either direction or a deleted account', async () => {
      await seedPeople();
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, EVE])));
      await seed({ [`contacts/${ALICE.uid}/${EVE.uid}`]: { name: EVE.name, email: EVE.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, EVE])));
      await seed({ [`blocks/${ALICE.uid}/${CAROL.uid}`]: { name: CAROL.name, email: CAROL.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL])));
      await seed({
        [`blocks/${ALICE.uid}/${CAROL.uid}`]: null,
        [`blocks/${CAROL.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 },
      });
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL])));
      await seed({ [`blocks/${CAROL.uid}/${ALICE.uid}`]: null, [`deletedUsers/${CAROL.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL])));
    });

    it('should reject an initial member as admin, a client joinedAt and an entry with leftAt', async () => {
      await seedPeople();
      const base = w20(ALICE, [BOB, CAROL]);
      await assertFails(db(ALICE).ref().update({ ...base, [member(BOB.uid)]: { role: 'admin', joinedAt: NOW, name: BOB.name } }));
      await assertFails(db(ALICE).ref().update({ ...base, [member(BOB.uid)]: { role: 'member', joinedAt: Date.now(), name: BOB.name } }));
      await assertFails(
        db(ALICE).ref().update({ ...base, [member(BOB.uid)]: { role: 'member', joinedAt: NOW, leftAt: NOW, name: BOB.name } }),
      );
    });

    it('should reject an empty, 61-character or space-padded name, and accept 1 and 60 characters', async () => {
      for (const name of ['', 'x'.repeat(61), ' Projeto', 'Projeto ']) {
        await env.clearDatabase();
        await seedPeople();
        await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL], G, name)));
      }
      for (const name of ['x', 'y'.repeat(60)]) {
        await env.clearDatabase();
        await seedPeople();
        await assertSucceeds(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL], G, name)));
      }
    });

    it('should reject photo, updatedAt or any extra field in chats/g', async () => {
      await seedPeople();
      for (const field of ['photo', 'updatedAt', 'extra']) {
        await assertFails(
          db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [`chats/${G}`]: { name: GROUP_NAME, createdAt: NOW, createdBy: ALICE.uid, [field]: 'x' } }),
        );
      }
    });

    it('should reject overwriting an existing chat by a non-admin and changing createdBy/createdAt by the admin', async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(`chats/${G}`).set({ name: 'Meu', createdAt: NOW, createdBy: BOB.uid }));
      await assertFails(db(ALICE).ref(`chats/${G}/createdBy`).set(BOB.uid));
      await assertFails(db(ALICE).ref(`chats/${G}/createdAt`).set(NOW));
    });

    it('should reject deleting chats/g by anyone', async () => {
      await seedGroup();
      for (const user of [ALICE, BOB, EVE]) {
        await assertFails(db(user).ref(`chats/${G}`).remove());
      }
      await assertFails(db(ALICE).ref(`chats/${G}/name`).remove());
    });

    it('should reject W20 from an account with the deletion marker', async () => {
      await seedPeople();
      await seed({ [`deletedUsers/${ALICE.uid}`]: { deletedAt: 1 } });
      await assertFails(db(ALICE).ref().update(w20(ALICE, [BOB, CAROL])));
    });

    it('should reject a copied member name different from users/x/name, and accept it missing', async () => {
      await seedPeople();
      await assertFails(
        db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [member(BOB.uid)]: { role: 'member', joinedAt: NOW, name: 'Outro' } }),
      );
      await assertSucceeds(
        db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [member(BOB.uid)]: { role: 'member', joinedAt: NOW } }),
      );
    });
  });

  describe('chatMembers: papéis, sair, nome (W21–W23, W25)', () => {
    it('should let the admin add Dan (W21) with his summary and the name of the group', async () => {
      await seedGroup();
      await assertSucceeds(db(ALICE).ref().update(w21(ALICE, DAN, [BOB, CAROL])));
      assert.equal(await read(`conversations/${DAN.uid}/${G}/unreadCount`), 1);
      assert.equal(await read(`conversations/${DAN.uid}/${G}/name`), GROUP_NAME);
    });

    it('should reject Carol (promoted) adding Dan, who is not her contact, and an admin adding a blocked contact', async () => {
      await seedGroup({ carol: { role: 'admin', joinedAt: 100 } });
      await assertFails(db(CAROL).ref().update(w21(CAROL, DAN, [ALICE, BOB])));
      await seed({ [`blocks/${DAN.uid}/${ALICE.uid}`]: { name: ALICE.name, email: ALICE.email, createdAt: 1 } });
      await assertFails(db(ALICE).ref().update(w21(ALICE, DAN, [BOB, CAROL])));
      await seed({
        [`blocks/${DAN.uid}/${ALICE.uid}`]: null,
        [`blocks/${ALICE.uid}/${DAN.uid}`]: { name: DAN.name, email: DAN.email, createdAt: 1 },
      });
      await assertFails(db(ALICE).ref().update(w21(ALICE, DAN, [BOB, CAROL])));
    });

    it('should reject a regular member adding, removing, renaming or promoting', async () => {
      await seedGroup();
      await seed(contactPair(BOB, DAN));
      await assertFails(db(BOB).ref().update(w21(BOB, DAN, [ALICE, CAROL])));
      await assertFails(db(BOB).ref().update(w22(BOB, CAROL, [ALICE])));
      await assertFails(db(BOB).ref().update(w24(BOB, [ALICE, CAROL], 'Novo')));
      await assertFails(db(BOB).ref().update(w25(BOB, CAROL, [ALICE, CAROL])));
    });

    it('should let the admin readmit who left with a new joinedAt (whole node, no leftAt)', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertSucceeds(db(ALICE).ref().update(w21(ALICE, CAROL, [BOB])));
      const entry = (await read(member(CAROL.uid))) as { joinedAt: number; leftAt?: number };
      assert.ok(entry.joinedAt > 250);
      assert.equal(entry.leftAt, undefined);
    });

    it('should reject who left readmitting themselves (removing leftAt or rewriting the node)', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(CAROL).ref(member(`${CAROL.uid}/leftAt`)).remove());
      await assertFails(db(CAROL).ref(member(CAROL.uid)).set({ role: 'member', joinedAt: NOW, name: CAROL.name }));
    });

    it('should reject a member changing their own joinedAt, backwards or forwards', async () => {
      await seedGroup({ bob: { joinedAt: 150 } });
      await assertFails(db(BOB).ref(member(`${BOB.uid}/joinedAt`)).set(100));
      await assertFails(db(BOB).ref(member(`${BOB.uid}/joinedAt`)).set(200));
      await assertFails(db(BOB).ref(member(`${BOB.uid}/joinedAt`)).set(NOW));
    });

    it('should reject a member promoting themselves or changing the role of another', async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(member(`${BOB.uid}/role`)).set('admin'));
      await assertFails(db(BOB).ref(member(`${CAROL.uid}/role`)).set('admin'));
      await assertFails(db(BOB).ref(member(`${ALICE.uid}/role`)).set('member'));
    });

    it('should reject an admin demoting another admin or themselves (BR-GRP-012)', async () => {
      await seedGroup({ carol: { role: 'admin', joinedAt: 100 } });
      await assertFails(db(ALICE).ref(member(`${CAROL.uid}/role`)).set('member'));
      await assertFails(db(ALICE).ref(member(`${ALICE.uid}/role`)).set('member'));
    });

    it('should let the admin promote an active member (W25), but not who left nor who is already admin', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(ALICE).ref().update(w25(ALICE, CAROL, [BOB])));
      await assertSucceeds(db(ALICE).ref().update(w25(ALICE, BOB, [BOB])));
      assert.equal(await read(member(`${BOB.uid}/role`)), 'admin');
      await assertFails(db(ALICE).ref().update(w25(ALICE, BOB, [BOB], 'm10')));
    });

    it('should let a member leave (W23) and the last admin leave promoting the oldest member, with no promotion message', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref().update(w23(BOB, [ALICE, CAROL])));
      await assertSucceeds(db(ALICE).ref().update(w23(ALICE, [CAROL], CAROL, 'm10')));
      assert.equal(await read(member(`${CAROL.uid}/role`)), 'admin');
      assert.equal(await read(`messages/${G}/m10/event`), 'memberLeft');
    });

    it('should reject a client leftAt and rewriting the leftAt of who already left', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(BOB).ref(member(`${BOB.uid}/leftAt`)).set(Date.now()));
      await assertFails(db(CAROL).ref(member(`${CAROL.uid}/leftAt`)).set(NOW));
      await assertFails(db(ALICE).ref(member(`${CAROL.uid}/leftAt`)).set(NOW));
    });

    it('should let the admin remove a member (W22) and another admin', async () => {
      await seedGroup({ carol: { role: 'admin', joinedAt: 100 } });
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, BOB, [CAROL])));
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, CAROL, [], 'm10')));
    });

    it('should reject the second of two admins removing each other (BA-3 = A)', async () => {
      await seedGroup({ carol: { role: 'admin', joinedAt: 100 } });
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, CAROL, [BOB])));
      await assertFails(db(CAROL).ref().update(w22(CAROL, ALICE, [BOB], 'm10')));
    });

    it('should reject an admin who left or was removed adding, removing, renaming or promoting', async () => {
      await seedGroup({ alice: { role: 'admin', joinedAt: 100, leftAt: 250 } });
      await assertFails(db(ALICE).ref().update(w21(ALICE, DAN, [BOB, CAROL])));
      await assertFails(db(ALICE).ref().update(w22(ALICE, BOB, [CAROL])));
      await assertFails(db(ALICE).ref().update(w24(ALICE, [BOB, CAROL], 'Novo')));
      await assertFails(db(ALICE).ref().update(w25(ALICE, BOB, [BOB, CAROL])));
    });

    it('should let a member update their own copied name equal to users (W2), but not a different one nor the name of another', async () => {
      await seedGroup({ bob: { joinedAt: 100, name: 'Bob' } });
      await seed({ [`users/${BOB.uid}/name`]: 'Bob Lima' });
      await assertFails(db(BOB).ref(member(`${BOB.uid}/name`)).set('Roberto'));
      await assertSucceeds(db(BOB).ref(member(`${BOB.uid}/name`)).set('Bob Lima'));
      await assertFails(db(BOB).ref(member(`${CAROL.uid}/name`)).set(CAROL.name));
    });

    it('should reject deleting a whole chatMembers entry (owner, admin, Eve)', async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(member(BOB.uid)).remove());
      await assertFails(db(ALICE).ref(member(BOB.uid)).remove());
      await assertFails(db(EVE).ref(member(BOB.uid)).remove());
      await assertFails(db(ALICE).ref(`chatMembers/${G}`).remove());
    });

    it('should reject an extra field in chatMembers/g/x', async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(member(`${BOB.uid}/photo`)).set('x'));
      await assertFails(
        db(ALICE).ref().update({ ...w21(ALICE, DAN, [BOB, CAROL]), [member(DAN.uid)]: { role: 'member', joinedAt: NOW, name: DAN.name, extra: 1 } }),
      );
    });
  });

  describe('ler chats e chatMembers', () => {
    it('should let an active member read chats/g and the whole chatMembers/g list', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref(`chats/${G}`).get());
      await assertSucceeds(db(BOB).ref(`chatMembers/${G}`).get());
    });

    it('should let who left read chats/g, also after a later rename (BR-GRP-011)', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 } });
      await assertSucceeds(db(ALICE).ref().update(w24(ALICE, [CAROL], 'Projeto 2027')));
      const chat = await assertSucceeds(db(BOB).ref(`chats/${G}`).get());
      assert.equal(chat.val().name, 'Projeto 2027');
    });

    it('should deny who left reading the chatMembers/g list (Q-DM-8 = B)', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(BOB).ref(`chatMembers/${G}`).get());
    });

    it('should let who left read by id only their own entry and those who shared the group with them', async () => {
      // Bob esteve de 200 a 400. Carol: ativa desde 100. Alice: 100–300. Dan: 50–150 (saiu
      // antes de Bob entrar). Eve: entrou em 500 (depois da saída). frank: sem entrada.
      await seedGroup({
        alice: { role: 'admin', joinedAt: 100, leftAt: 300 },
        bob: { joinedAt: 200, leftAt: 400 },
        dan: { joinedAt: 50, leftAt: 150 },
        eve: { joinedAt: 500 },
      });
      await assertSucceeds(db(BOB).ref(member(BOB.uid)).get());
      await assertSucceeds(db(BOB).ref(member(CAROL.uid)).get());
      await assertSucceeds(db(BOB).ref(member(ALICE.uid)).get());
      await assertFails(db(BOB).ref(member(DAN.uid)).get());
      await assertFails(db(BOB).ref(member(EVE.uid)).get());
      await assertFails(db(BOB).ref(member('frank')).get());
    });

    it('should deny who left reading a member added after the exit (W21) and one readmitted after it', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 }, carol: { joinedAt: 100, leftAt: 260 } });
      await assertSucceeds(db(ALICE).ref().update(w21(ALICE, DAN, [])));
      await assertFails(db(BOB).ref(member(DAN.uid)).get());
      await assertSucceeds(db(BOB).ref(member(CAROL.uid)).get());
      await assertSucceeds(db(ALICE).ref().update(w21(ALICE, CAROL, [DAN], 'm10')));
      await assertFails(db(BOB).ref(member(CAROL.uid)).get());
    });

    it("should cancel Bob's listener on the chatMembers/g list when Alice removes him (W22)", async () => {
      await seedGroup();
      const listener = listen(db(BOB).ref(`chatMembers/${G}`));
      await sleep(300);
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, BOB, [CAROL])));
      await listener.waitForCancel();
      assert.deepEqual(listener.events, ['value', 'cancel']);
    });

    it('should deny Eve, Dan (before joining) and anonymous, and anyone reading the chats/chatMembers roots', async () => {
      await seedGroup();
      for (const reader of [db(EVE), db(DAN), anonDb()]) {
        await assertFails(reader.ref(`chats/${G}`).get());
        await assertFails(reader.ref(`chatMembers/${G}`).get());
        await assertFails(reader.ref(member(ALICE.uid)).get());
      }
      await assertFails(db(ALICE).ref('chats').get());
      await assertFails(db(ALICE).ref('chatMembers').get());
    });
  });

  describe('mensagens de grupo: enviar (W12, W13)', () => {
    it('should let Bob send W12 to Alice and Carol', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL])));
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/unreadCount`), 1);
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/lastMessage`), 'Oi, grupo');
    });

    it('should let Bob send W13 (image + attachment) to Alice and Carol', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref().update(w13g(BOB, [ALICE, CAROL])));
      assert.equal(await read(`conversations/${ALICE.uid}/${G}/lastMessageType`), 'image');
    });

    it('should accept W12 and W13 between members who blocked each other, with the preview for the blocker (FR-GRP-005)', async () => {
      await seedGroup();
      await seed({ [`blocks/${CAROL.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 } });
      await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL])));
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/lastMessageId`), 'm9');
      await seed({ [`blocks/${BOB.uid}/${CAROL.uid}`]: { name: CAROL.name, email: CAROL.email, createdAt: 1 } });
      await assertSucceeds(db(BOB).ref().update(w13g(BOB, [ALICE, CAROL], 'm10')));
    });

    it('should deny Eve writing in messages/G, who left sending and an account with the marker sending', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(EVE).ref(`messages/${G}/m9`).set({ senderUid: EVE.uid, type: 'text', text: 'oi', createdAt: NOW }));
      await assertFails(db(CAROL).ref().update(w12(CAROL, [ALICE, BOB])));
      await assertFails(db(CAROL).ref(`messages/${G}/m9`).set({ senderUid: CAROL.uid, type: 'text', text: 'oi', createdAt: NOW }));
      await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
      await assertFails(db(BOB).ref().update(w12(BOB, [ALICE])));
    });

    it("should reject a W12 that writes Eve's summary or the summary of who left before", async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      await assertFails(db(BOB).ref().update(w12(BOB, [ALICE, EVE])));
      await assertFails(db(BOB).ref().update(w12(BOB, [ALICE, CAROL])));
      await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE])));
    });

    it('should accept a W12 without the summary of an active member (added at the same instant)', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE])));
      assert.equal(await read(`conversations/${CAROL.uid}/${G}/lastMessageId`), 'm3');
    });

    it('should accept a W12 with typing/G/bob = null (STEP-PRS-02, W27; more in typing.rules.test.mts)', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`typing/${G}/${BOB.uid}`]: null }));
    });

    it('should reject system without event, system with text or image, and text with event, targetUid or name', async () => {
      await seedGroup();
      const message = `messages/${G}/m9`;
      await assertFails(db(BOB).ref(message).set({ senderUid: BOB.uid, type: 'system', createdAt: NOW }));
      await assertFails(
        db(BOB).ref().update({ ...w23(BOB, [ALICE, CAROL]), [message]: systemMessage(BOB, 'memberLeft', { targetUid: BOB.uid, text: 'saiu' }) }),
      );
      await assertFails(
        db(BOB).ref().update({
          ...w23(BOB, [ALICE, CAROL]),
          [message]: systemMessage(BOB, 'memberLeft', { targetUid: BOB.uid, image: { thumbnail: THUMB, width: 1, height: 1 } }),
        }),
      );
      for (const extra of [{ event: 'memberLeft' }, { targetUid: ALICE.uid }, { name: 'Projeto' }]) {
        await assertFails(
          db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [message]: { senderUid: BOB.uid, type: 'text', text: 'oi', createdAt: NOW, ...extra } }),
        );
      }
    });

    it('should reject a system message in a 1:1 chat', async () => {
      await seedPeople();
      const c = chatId(ALICE.uid, BOB.uid);
      await assertFails(db(ALICE).ref(`messages/${c}/m1`).set(systemMessage(ALICE, 'groupCreated')));
      const changes = w11(ALICE, BOB, 'm1', '');
      changes[`messages/${c}/m1`] = systemMessage(ALICE, 'groupCreated');
      for (const owner of [ALICE, BOB]) {
        changes[`conversations/${owner.uid}/${c}/lastMessageType`] = 'system';
      }
      await assertFails(db(ALICE).ref().update(changes));
    });

    it("should reject a preview in another member's summary that differs from the message or points to an old one", async () => {
      await seedGroup();
      await assertFails(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`${summaryOf(CAROL)}/lastMessage`]: 'outro' }));
      await assertFails(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`${summaryOf(CAROL)}/lastMessageType`]: 'image' }));
      await assertFails(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`${summaryOf(CAROL)}/lastSenderUid`]: ALICE.uid }));
      await assertFails(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`${summaryOf(CAROL)}/updatedAt`]: 1 }));
      await assertFails(
        db(BOB).ref().update({
          [`${summaryOf(CAROL)}/lastMessageId`]: 'm2',
          [`${summaryOf(CAROL)}/lastMessage`]: 'oi',
          [`${summaryOf(CAROL)}/lastMessageType`]: 'text',
          [`${summaryOf(CAROL)}/lastSenderUid`]: BOB.uid,
          [`${summaryOf(CAROL)}/updatedAt`]: 200,
          [`${summaryOf(CAROL)}/unreadCount`]: INC,
        }),
      );
    });

    it("should reject +2 or +1 without a new message in another member's counter, and zeroing it", async () => {
      await seedGroup();
      await assertFails(db(BOB).ref().update({ ...w12(BOB, [ALICE, CAROL]), [`${summaryOf(CAROL)}/unreadCount`]: { '.sv': { increment: 2 } } }));
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/unreadCount`).set(INC));
      await seed({ [`${summaryOf(CAROL)}/unreadCount`]: 3 });
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/unreadCount`).set(0));
    });

    it('should reject another member writing archivedAt, clearedAt or hiddenLastMessageId in my group summary', async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/archivedAt`).set(NOW));
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/clearedAt`).set(NOW));
      await seed({ [`hiddenMessages/${CAROL.uid}/${G}/m3`]: true });
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/hiddenLastMessageId`).set('m3'));
    });

    it("should reject a regular member changing or deleting the name in another member's summary (BR-GRP-008)", async () => {
      await seedGroup();
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/name`).set('Outro'));
      await assertFails(db(BOB).ref(`${summaryOf(CAROL)}/name`).remove());
    });

    it('should let the owner write their own summary name equal to chats/g/name (who left, after a rename), not a different one', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 } });
      await assertSucceeds(db(ALICE).ref().update(w24(ALICE, [CAROL], 'Projeto 2027')));
      assert.equal(await read(`${summaryOf(BOB)}/name`), GROUP_NAME);
      await assertFails(db(BOB).ref(`${summaryOf(BOB)}/name`).set('Outro'));
      await assertSucceeds(db(BOB).ref(`${summaryOf(BOB)}/name`).set('Projeto 2027'));
    });

    it('should reject Eve (not a member) writing her own conversations/eve/G (oracle)', async () => {
      await seedGroup();
      await assertFails(db(EVE).ref(summaryOf(EVE)).set(storedSummary('m3', CAROL.uid, 300)));
    });

    it('should accept a W12 with 20 members (performance of the rule)', async () => {
      await seedPeople();
      const others: TestUser[] = [];
      const extra: Record<string, unknown> = {};
      for (let index = 0; index < 19; index++) {
        const uid = `member${index}`;
        others.push({ uid, email: `${uid}@example.com`, name: uid });
        extra[member(uid)] = { role: 'member', joinedAt: 100 };
        extra[`conversations/${uid}/${G}`] = storedSummary('m1', ALICE.uid, 100);
      }
      await seed({
        [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
        [member(ALICE.uid)]: { role: 'admin', joinedAt: 100 },
        [`conversations/${ALICE.uid}/${G}`]: storedSummary('m1', ALICE.uid, 100),
        [`messages/${G}/m1`]: { senderUid: ALICE.uid, type: 'system', event: 'groupCreated', createdAt: 100 },
        ...extra,
      });
      const start = Date.now();
      await assertSucceeds(db(ALICE).ref().update(w12(ALICE, others)));
      assert.ok(Date.now() - start < 5000);
    });
  });

  describe('mensagens de sistema («SYSTEM_EVENT_OK»)', () => {
    const message = `messages/${G}/m9`;

    it('should reject groupCreated outside the creation and with targetUid', async () => {
      await seedGroup();
      await assertFails(db(ALICE).ref().update({ ...previews(ALICE, [BOB, CAROL], 'm9'), [message]: systemMessage(ALICE, 'groupCreated') }));
      await seed({ [`chats/${G}`]: null, [`chatMembers/${G}`]: null, [`messages/${G}`]: null, [`conversations/${ALICE.uid}/${G}`]: null, [`conversations/${BOB.uid}/${G}`]: null, [`conversations/${CAROL.uid}/${G}`]: null });
      await assertFails(
        db(ALICE).ref().update({ ...w20(ALICE, [BOB, CAROL]), [`messages/${G}/m0`]: systemMessage(ALICE, 'groupCreated', { targetUid: BOB.uid }) }),
      );
    });

    it('should reject memberAdded without the new entry in the same update, targeting me or without targetUid', async () => {
      await seedGroup();
      const added = w21(ALICE, DAN, [BOB, CAROL]);
      const withoutEntry = { ...added };
      delete withoutEntry[member(DAN.uid)];
      await assertFails(db(ALICE).ref().update(withoutEntry));
      await assertFails(db(ALICE).ref().update({ ...added, [message]: systemMessage(ALICE, 'memberAdded', { targetUid: ALICE.uid }) }));
      await assertFails(db(ALICE).ref().update({ ...added, [message]: systemMessage(ALICE, 'memberAdded') }));
    });

    it('should reject memberRemoved without leftAt = now, of who had already left, and targeting me', async () => {
      await seedGroup({ carol: { joinedAt: 100, leftAt: 250 } });
      const removed = w22(ALICE, BOB, []);
      const withoutLeftAt = { ...removed };
      delete withoutLeftAt[member(`${BOB.uid}/leftAt`)];
      await assertFails(db(ALICE).ref().update(withoutLeftAt));
      await assertFails(
        db(ALICE).ref().update({ ...previews(ALICE, [BOB], 'm9'), [message]: systemMessage(ALICE, 'memberRemoved', { targetUid: CAROL.uid }) }),
      );
      await assertFails(db(ALICE).ref().update({ ...removed, [message]: systemMessage(ALICE, 'memberRemoved', { targetUid: ALICE.uid }) }));
    });

    it('should reject memberLeft targeting another member and without writing my leftAt', async () => {
      await seedGroup();
      const left = w23(BOB, [ALICE, CAROL]);
      await assertFails(db(BOB).ref().update({ ...left, [message]: systemMessage(BOB, 'memberLeft', { targetUid: CAROL.uid }) }));
      const withoutLeftAt = { ...left };
      delete withoutLeftAt[member(`${BOB.uid}/leftAt`)];
      await assertFails(db(BOB).ref().update(withoutLeftAt));
    });

    it('should reject groupRenamed without changing chats/name, without name, with another name or with targetUid', async () => {
      await seedGroup();
      await assertFails(db(ALICE).ref().update(w24(ALICE, [BOB, CAROL], GROUP_NAME)));
      const renamed = w24(ALICE, [BOB, CAROL], 'Projeto 2027');
      await assertFails(db(ALICE).ref().update({ ...renamed, [message]: systemMessage(ALICE, 'groupRenamed') }));
      await assertFails(db(ALICE).ref().update({ ...renamed, [message]: systemMessage(ALICE, 'groupRenamed', { name: 'Outro' }) }));
      await assertFails(
        db(ALICE).ref().update({ ...renamed, [message]: systemMessage(ALICE, 'groupRenamed', { name: 'Projeto 2027', targetUid: BOB.uid }) }),
      );
      await assertSucceeds(db(ALICE).ref().update(renamed));
    });

    it('should reject adminPromoted without changing the role, of who is already admin, and with name', async () => {
      await seedGroup({ carol: { role: 'admin', joinedAt: 100 } });
      await assertFails(
        db(ALICE).ref().update({ ...previews(ALICE, [BOB, CAROL], 'm9'), [message]: systemMessage(ALICE, 'adminPromoted', { targetUid: BOB.uid }) }),
      );
      await assertFails(db(ALICE).ref().update(w25(ALICE, CAROL, [BOB, CAROL])));
      await assertFails(
        db(ALICE).ref().update({ ...w25(ALICE, BOB, [BOB, CAROL]), [message]: systemMessage(ALICE, 'adminPromoted', { targetUid: BOB.uid, name: 'x' }) }),
      );
    });

    it('should reject an event outside the list and an empty or 129-character targetUid', async () => {
      await seedGroup();
      const left = w23(BOB, [ALICE, CAROL]);
      await assertFails(db(BOB).ref().update({ ...left, [message]: systemMessage(BOB, 'memberJoined', { targetUid: BOB.uid }) }));
      await assertFails(db(BOB).ref().update({ ...left, [message]: systemMessage(BOB, 'memberLeft', { targetUid: '' }) }));
      await assertFails(db(BOB).ref().update({ ...left, [message]: systemMessage(BOB, 'memberLeft', { targetUid: 'x'.repeat(129) }) }));
    });

    it('should reject editing or deleting a system message (node or field, G10)', async () => {
      await seedGroup();
      await assertFails(db(ALICE).ref(`messages/${G}/m1`).set(systemMessage(ALICE, 'groupCreated')));
      await assertFails(db(ALICE).ref(`messages/${G}/m1/event`).set('memberLeft'));
      await assertFails(db(ALICE).ref(`messages/${G}/m1`).remove());
    });

    it('should let Bob hide a system message for himself (W16, BR-MSG-007)', async () => {
      await seedGroup();
      await assertSucceeds(db(BOB).ref(`hiddenMessages/${BOB.uid}/${G}/m1`).set(true));
    });
  });

  describe('ler mensagens de grupo (BR-GRP-003, BR-GRP-011, STEP-MSG-05)', () => {
    it('should let a member read startAt(joinedAt).limitToLast(50) and older pages with endAt(cursor, key)', async () => {
      await seedGroup({ bob: { joinedAt: 200 } });
      const page = await assertSucceeds(groupQuery(BOB, 200).get());
      assert.deepEqual(Object.keys(page.val() ?? {}), ['m2', 'm3']);
      const older = await assertSucceeds(
        db(BOB).ref(`messages/${G}`).orderByChild('createdAt').startAt(200).endAt(300, 'm3').limitToLast(51).get(),
      );
      assert.deepEqual(Object.keys(older.val() ?? {}), ['m2', 'm3']);
    });

    it('should reject without startAt, startAt joinedAt ± 1, without limit, limitToLast(101) or without orderByChild', async () => {
      await seedGroup({ bob: { joinedAt: 200 } });
      const ref = db(BOB).ref(`messages/${G}`);
      await assertFails(ref.orderByChild('createdAt').limitToLast(50).get());
      await assertFails(groupQuery(BOB, 199).get());
      await assertFails(groupQuery(BOB, 201).get());
      await assertFails(ref.orderByChild('createdAt').startAt(200).get());
      await assertFails(groupQuery(BOB, 200, { limit: 101 }).get());
      await assertFails(ref.orderByKey().startAt('200').limitToLast(50).get());
      await assertFails(ref.get());
    });

    it('should require startAt(clearedAt + 1) after clearing when it is after joinedAt (W19)', async () => {
      await seedGroup();
      await seed({ [`${summaryOf(BOB)}/clearedAt`]: 250 });
      const page = await assertSucceeds(groupQuery(BOB, 251).get());
      assert.deepEqual(Object.keys(page.val() ?? {}), ['m3']);
      await assertFails(groupQuery(BOB, 100).get());
    });

    it('should keep startAt(joinedAt) when clearedAt + 1 <= joinedAt (readmitted after clearing)', async () => {
      await seedGroup({ bob: { joinedAt: 200 } });
      await seed({ [`${summaryOf(BOB)}/clearedAt`]: 50 });
      await assertSucceeds(groupQuery(BOB, 200).get());
      await assertFails(groupQuery(BOB, 51).get());
    });

    it('should let who left read only the window that ends at leftAt', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 } });
      const window = await assertSucceeds(groupQuery(BOB, 100, { endAt: 250, limit: 100 }).get());
      assert.deepEqual(Object.keys(window.val() ?? {}), ['m1', 'm2']);
      await assertSucceeds(groupQuery(BOB, 100, { endAt: 250 }).get());
      await assertFails(groupQuery(BOB, 100).get());
      await assertFails(groupQuery(BOB, 100, { endAt: 249 }).get());
      await assertFails(groupQuery(BOB, 100, { endAt: 251 }).get());
    });

    it('should include the memberRemoved message in the window of who was removed (same createdAt as leftAt)', async () => {
      await seedGroup();
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, BOB, [CAROL])));
      const leftAt = (await read(member(`${BOB.uid}/leftAt`))) as number;
      const window = await assertSucceeds(groupQuery(BOB, 100, { endAt: leftAt, limit: 100 }).get());
      assert.ok(Object.keys(window.val() ?? {}).includes('m9'));
    });

    it('should read a message by id only inside the window (before joinedAt, equal, after leftAt, missing)', async () => {
      await seedGroup({ bob: { joinedAt: 200, leftAt: 250 } });
      await assertFails(db(BOB).ref(`messages/${G}/m1`).get());
      await assertSucceeds(db(BOB).ref(`messages/${G}/m2`).get());
      await assertFails(db(BOB).ref(`messages/${G}/m3`).get());
      await assertSucceeds(db(BOB).ref(`messages/${G}/missing`).get());
    });

    it('should deny Eve and anonymous reading messages/G by query or by id', async () => {
      await seedGroup();
      await assertFails(groupQuery(EVE, 100).get());
      await assertFails(db(EVE).ref(`messages/${G}/m2`).get());
      await assertFails(anonDb().ref(`messages/${G}/m2`).get());
      await assertFails(anonDb().ref(`messages/${G}`).orderByChild('createdAt').startAt(100).limitToLast(50).get());
    });

    // Emulador (2026-12-25): a consulta de mensagens NÃO recebe o evento de cancelamento
    // quando a regra deixa de valer; ela só para de receber dados (revogada em silêncio).
    // Listeners simples (chatMembers/g) recebem o cancelamento. Por isso o app decide pela
    // própria entrada de chatMembers e pelo resumo, nunca pelo erro (write-sets, "Leituras").
    it("should stop delivering new messages to Bob's query listener when Alice removes him (W22)", async () => {
      await seedGroup();
      const removal = listenKeys(groupQuery(BOB, 100));
      await sleep(300);
      await assertSucceeds(db(ALICE).ref().update(w22(ALICE, BOB, [CAROL])));
      await assertSucceeds(db(ALICE).ref().update(w12(ALICE, [CAROL], 'm10')));
      await sleep(1000);
      removal.stop();
      assert.ok(removal.keys.length > 0);
      assert.ok(!removal.keys.includes('m10'));
    });

    it("should stop delivering new messages to Carol's query listener when she clears the chat (W19)", async () => {
      await seedGroup();
      const clearing = listenKeys(groupQuery(CAROL, 100));
      await sleep(300);
      await assertSucceeds(
        db(CAROL).ref().update({ [`${summaryOf(CAROL)}/clearedAt`]: NOW, [`${summaryOf(CAROL)}/unreadCount`]: 0, [`${summaryOf(CAROL)}/archivedAt`]: null }),
      );
      await assertSucceeds(db(BOB).ref().update(w12(BOB, [ALICE, CAROL], 'm10')));
      await sleep(1000);
      clearing.stop();
      assert.ok(clearing.keys.length > 0);
      assert.ok(!clearing.keys.includes('m10'));
    });

    it('should let a member read the messages of who blocked them in the group (FR-GRP-005)', async () => {
      await seedGroup();
      await seed({
        [`blocks/${BOB.uid}/${CAROL.uid}`]: { name: CAROL.name, email: CAROL.email, createdAt: 1 },
        [`blocks/${CAROL.uid}/${BOB.uid}`]: { name: BOB.name, email: BOB.email, createdAt: 1 },
      });
      const page = await assertSucceeds(groupQuery(BOB, 100).get());
      assert.ok(Object.keys(page.val() ?? {}).includes('m3'));
    });
  });

  describe('anexos de grupo', () => {
    async function seedImages(members: Record<string, MemberSeed>) {
      await seedGroup(members);
      await seed({
        [`messages/${G}/i1`]: { senderUid: CAROL.uid, type: 'image', image: { thumbnail: THUMB, width: 1, height: 1 }, createdAt: 150 },
        [`attachments/${G}/i1`]: FULL,
        [`messages/${G}/i2`]: { senderUid: CAROL.uid, type: 'image', image: { thumbnail: THUMB, width: 1, height: 1 }, createdAt: 350 },
        [`attachments/${G}/i2`]: FULL,
      });
    }

    it('should let a member read an attachment inside the window', async () => {
      await seedImages({});
      await assertSucceeds(db(BOB).ref(`attachments/${G}/i1`).get());
    });

    it('should deny a new member (Dan, after W21) reading an attachment from before joining', async () => {
      await seedImages({});
      await assertSucceeds(db(ALICE).ref().update(w21(ALICE, DAN, [BOB, CAROL])));
      await assertFails(db(DAN).ref(`attachments/${G}/i1`).get());
    });

    it('should let who left read an attachment from before the exit, not from after', async () => {
      await seedImages({ bob: { joinedAt: 100, leftAt: 250 } });
      await assertSucceeds(db(BOB).ref(`attachments/${G}/i1`).get());
      await assertFails(db(BOB).ref(`attachments/${G}/i2`).get());
    });

    it('should deny Eve reading the attachment and anyone reading the attachments/G list', async () => {
      await seedImages({});
      await assertFails(db(EVE).ref(`attachments/${G}/i1`).get());
      await assertFails(db(BOB).ref(`attachments/${G}`).get());
    });

    it('should reject a group attachment without its image message, overwriting and deleting it', async () => {
      await seedImages({});
      await assertFails(db(BOB).ref(`attachments/${G}/i9`).set(FULL));
      await assertFails(db(CAROL).ref(`attachments/${G}/i1`).set(FULL));
      await assertFails(db(CAROL).ref(`attachments/${G}/i1`).remove());
    });
  });

  describe('hiddenMessages de grupo (W16)', () => {
    it('should let a member hide a message in the window, with the mark in the summary when it is the last', async () => {
      await seedGroup();
      await assertSucceeds(
        db(BOB).ref().update({ [`hiddenMessages/${BOB.uid}/${G}/m3`]: true, [`${summaryOf(BOB)}/hiddenLastMessageId`]: 'm3' }),
      );
    });

    it('should let who left hide a message from before the exit', async () => {
      await seedGroup({ bob: { joinedAt: 100, leftAt: 250 } });
      await assertSucceeds(db(BOB).ref(`hiddenMessages/${BOB.uid}/${G}/m2`).set(true));
    });

    it('should reject hiding a message from before joining or after leaving, and Eve hiding a group message', async () => {
      await seedGroup({ bob: { joinedAt: 200, leftAt: 250 } });
      await assertFails(db(BOB).ref(`hiddenMessages/${BOB.uid}/${G}/m1`).set(true));
      await assertFails(db(BOB).ref(`hiddenMessages/${BOB.uid}/${G}/m3`).set(true));
      await assertFails(db(EVE).ref(`hiddenMessages/${EVE.uid}/${G}/m2`).set(true));
    });
  });
});
