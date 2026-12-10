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

describe('pedidos de contato', () => {
  const request = (from: TestUser) => ({
    name: from.name,
    email: from.email,
    createdAt: NOW,
  });

  it('should allow sending a request with your real name and email', async () => {
    await seedUsers();
    await assertSucceeds(
      db(ALICE)
        .ref(`contactRequests/${BOB.uid}/${ALICE.uid}`)
        .set(request(ALICE)),
    );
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

  it('should let the recipient decline (delete) a request', async () => {
    await seedUsers();
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE) },
    });
    await assertFails(
      db(EVE).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
    await assertSucceeds(
      db(BOB).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove(),
    );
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
  });

  it('should allow the recipient to accept a pending request atomically', async () => {
    await seedUsers();
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE) },
    });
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
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE) },
    });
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

  it('should allow sending a message and updating both conversation headers atomically', async () => {
    await seedUsers();
    await seedContacts();
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update({
          [`messages/${id}/m1`]: message(ALICE),
          [`conversations/${ALICE.uid}/${BOB.uid}`]: {
            name: BOB.name,
            email: BOB.email,
            lastMessage: 'Oi!',
            updatedAt: NOW,
          },
          [`conversations/${BOB.uid}/${ALICE.uid}`]: {
            name: ALICE.name,
            email: ALICE.email,
            lastMessage: 'Oi!',
            updatedAt: NOW,
          },
        }),
    );
  });

  it('should deny writing conversation headers for non-contacts', async () => {
    await seedUsers();
    await seedContacts();
    await assertFails(
      db(EVE)
        .ref(`conversations/${ALICE.uid}/${EVE.uid}`)
        .set({
          name: EVE.name,
          email: EVE.email,
          lastMessage: 'spam',
          updatedAt: NOW,
        }),
    );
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
  const header = (other: TestUser) => ({
    name: other.name,
    email: other.email,
    lastMessage: 'Oi!',
    updatedAt: NOW,
  });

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
    await assertSucceeds(
      db(ALICE)
        .ref(`users/${ALICE.uid}`)
        .set({ ...profile(ALICE), createdAt: NOW }),
    );
    await assertSucceeds(
      db(ALICE).ref(`userEmails/${emailKey(ALICE.email)}`).set(ALICE.uid),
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
  });

  it('should reject accepting a request from a deleted account', async () => {
    await seedUsers();
    await seed({
      [`contactRequests/${BOB.uid}/${ALICE.uid}`]: { ...profile(ALICE) },
    });
    await markDeleted(BOB);
    await assertFails(
      db(BOB)
        .ref()
        .update({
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
        }),
    );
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
    await assertFails(
      db(ALICE).ref(`conversations/${BOB.uid}/${ALICE.uid}`).set(header(ALICE)),
    );
    await assertFails(
      db(ALICE).ref(`conversations/${ALICE.uid}/${BOB.uid}`).set(header(BOB)),
    );
  });

  it('should still let a deleted account remove its own data', async () => {
    await seedUsers();
    await seedContacts();
    await seed({
      [`contactRequests/${ALICE.uid}/${EVE.uid}`]: { ...profile(EVE) },
      [`conversations/${ALICE.uid}/${BOB.uid}`]: {
        name: BOB.name,
        email: BOB.email,
        lastMessage: 'Oi!',
        updatedAt: 1,
      },
    });
    await markDeleted(ALICE);
    await assertSucceeds(
      db(ALICE).ref(`contactRequests/${ALICE.uid}/${EVE.uid}`).remove(),
    );
    await assertSucceeds(
      db(ALICE).ref(`conversations/${ALICE.uid}/${BOB.uid}`).remove(),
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

  it('should deny reading or writing the deletedUsers marker from the app until phase 4', async () => {
    await markDeleted(BOB);
    await assertFails(db(EVE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }));
    await assertFails(db(ALICE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW }));
    await assertFails(
      db(ALICE).ref(`deletedUsers/${ALICE.uid}`).set({ deletedAt: NOW, extra: 1 }),
    );
    await assertFails(db(ALICE).ref(`deletedUsers/${ALICE.uid}`).get());
    await assertFails(db(ALICE).ref(`deletedUsers/${BOB.uid}`).get());
    await assertFails(db(BOB).ref(`deletedUsers/${BOB.uid}`).remove());
    await assertFails(db(ALICE).ref('deletedUsers').get());
    await assertFails(anonDb().ref('deletedUsers').get());
  });
});

// STEP-SEC-01 / DM-2 (FR-SEC-002, FR-SEC-003, BR-SEC-002, BR-SEC-003).
// Expiração de 30 dias, sentRequests, declinedRequests e blocks ficam para a fase 2.
describe('pedidos: pedido cruzado e data do servidor', () => {
  const request = (from: TestUser, createdAt: unknown = NOW) => ({
    name: from.name,
    email: from.email,
    createdAt,
  });
  const send = (from: TestUser, to: TestUser, createdAt: unknown = NOW) =>
    db(from).ref(`contactRequests/${to.uid}/${from.uid}`).set(request(from, createdAt));

  it('should reject a crossed request when the opposite request exists', async () => {
    await seedUsers();
    await seed({ [`contactRequests/${ALICE.uid}/${BOB.uid}`]: profile(BOB) });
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
        .ref(`contactRequests/${BOB.uid}/${ALICE.uid}`)
        .set({ ...request(ALICE), extra: true }),
    );
    await seed({ [`deletedUsers/${BOB.uid}`]: { deletedAt: 1 } });
    await assertFails(send(ALICE, BOB));
  });

  it('should reject anonymous users sending, cancelling or accepting', async () => {
    await seedUsers();
    await seed({ [`contactRequests/${BOB.uid}/${ALICE.uid}`]: profile(ALICE) });
    await assertFails(
      anonDb().ref(`contactRequests/${BOB.uid}/${EVE.uid}`).set(request(EVE)),
    );
    await assertFails(anonDb().ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove());
    await assertFails(
      anonDb().ref(`contacts/${BOB.uid}/${ALICE.uid}`).set({
        name: ALICE.name,
        email: ALICE.email,
        createdAt: NOW,
      }),
    );
  });

  it('should let the sender cancel and resend their own pending request', async () => {
    await seedUsers();
    await assertSucceeds(send(ALICE, BOB));
    await assertSucceeds(send(ALICE, BOB));
    await assertSucceeds(db(ALICE).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove());
  });

  it('should reject a third party cancelling a request', async () => {
    await seedUsers();
    await seed({ [`contactRequests/${BOB.uid}/${ALICE.uid}`]: profile(ALICE) });
    await assertFails(db(EVE).ref(`contactRequests/${BOB.uid}/${ALICE.uid}`).remove());
  });

  it('should keep old requests with a client createdAt acceptable and declinable', async () => {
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
  const consume = { [`contactRequests/${BOB.uid}/${ALICE.uid}`]: null };
  const seedRequest = () =>
    seed({ [`contactRequests/${BOB.uid}/${ALICE.uid}`]: profile(ALICE) });

  it('should reject accepting with a forged createdAt on either side', async () => {
    await seedUsers();
    await seedRequest();
    await assertFails(
      db(BOB).ref().update({ ...side(BOB, ALICE, Date.now() - 60_000), ...side(ALICE, BOB), ...consume }),
    );
    await assertFails(
      db(BOB).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB, 1), ...consume }),
    );
  });

  it('should reject accepting without consuming the request in the same update', async () => {
    await seedUsers();
    await seedRequest();
    await assertFails(db(BOB).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB) }));
  });

  it('should reject creating only one side of the contact', async () => {
    await seedUsers();
    await seedRequest();
    await assertFails(db(BOB).ref().update({ ...side(BOB, ALICE), ...consume }));
    await assertFails(db(BOB).ref().update({ ...side(ALICE, BOB), ...consume }));
  });

  it('should reject the sender accepting their own request', async () => {
    await seedUsers();
    await seedRequest();
    await assertFails(
      db(ALICE).ref().update({ ...side(BOB, ALICE), ...side(ALICE, BOB), ...consume }),
    );
  });

  it('should reject accepting a request from a deleted account', async () => {
    await seedUsers();
    await seedRequest();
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
