// STEP-GRP-04 (rules-tests.md §9.2, rules-design §20): prova que as regras
// publicadas no STEP-GRP-03 aceitam os mapas EXATOS que o app grava para criar
// o grupo (W20), sair (W23) e copiar o nome nos grupos (W2), sem mudança de
// regra. Os mapas vêm das funções do app (src/modules/groups/group.writes.ts)
// e a escolha do novo administrador de src/lib/group-info.ts.
// Namespace próprio do emulador (demo-teams-groups-create), para rodar em
// paralelo com database.rules.test.mts. Rodam SOMENTE no Firebase Emulator:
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
import { leaveOutcome, otherActiveUids } from '../src/lib/group-info.ts';
import {
  buildCreateGroupUpdate,
  buildLeaveGroupUpdate,
  groupNameCopiesUpdate,
  type NewGroupMember,
} from '../src/modules/groups/group.writes.ts';

const NAMESPACE = 'demo-teams-groups-create';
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
const DAN = person('dan', 'Dan');
/** Mais 17 contatos de Alice: com Bob e Carol, 19 (criador + 19 = 20, BR-GRP-001). */
const EXTRA_CONTACTS = Array.from({ length: 17 }, (_unused, contactIndex) =>
  person(
    `user${String(contactIndex + 1).padStart(2, '0')}`,
    `Pessoa ${contactIndex + 1}`,
  ),
);
const EVERYONE = [ALICE, BOB, CAROL, DAN, ...EXTRA_CONTACTS];

/** `newGroupId()`: 20 caracteres de [-A-Za-z0-9] (G2). */
const G = '-Nabc-defGHIJ0123456';
const G2 = '-Nxyz-defGHIJ0123456';
const GROUP_NAME = 'Projeto';

let env: RulesTestEnvironment;

const db = (user: TestUser) =>
  env.authenticatedContext(user.uid, { email: user.email }).database(DB_URL);

async function seed(data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.database(DB_URL).ref().update(data);
  });
}

async function readRaw(path: string): Promise<unknown> {
  let value: unknown;
  await env.withSecurityRulesDisabled(async ctx => {
    value = (await ctx.database(DB_URL).ref(path).get()).val();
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

/** Perfis de todos; Alice é contato (nos dois lados) de todos os outros. */
async function seedPeople() {
  const data: Record<string, unknown> = {};
  for (const user of EVERYONE) {
    data[`users/${user.uid}`] = {
      name: user.name,
      email: user.email,
      createdAt: 1,
    };
    data[`userEmails/${emailKey(user.email)}`] = user.uid;
    data[`publicProfiles/${user.uid}`] = { name: user.name, updatedAt: 1 };
    if (user !== ALICE) {
      Object.assign(data, contactPair(ALICE, user));
    }
  }
  await seed(data);
}

/** W20 exatamente como o app (`createGroup`): nomes copiados do perfil público. */
const appW20 = (members: readonly TestUser[], groupId = G) =>
  buildCreateGroupUpdate({
    groupId,
    messageId: 'm0',
    myUid: ALICE.uid,
    myName: ALICE.name,
    name: GROUP_NAME,
    members: members.map(
      (member): NewGroupMember => ({ uid: member.uid, name: member.name }),
    ),
  });

type EntrySeed = {
  role?: 'admin' | 'member';
  joinedAt: number;
  leftAt?: number;
};

/** Grupo já existente (regras desligadas), com um resumo para cada entrada. */
async function seedGroup(entries: Record<string, EntrySeed>, groupId = G) {
  const data: Record<string, unknown> = {
    [`chats/${groupId}`]: {
      name: GROUP_NAME,
      createdAt: 100,
      createdBy: ALICE.uid,
    },
    [`messages/${groupId}/m1`]: {
      senderUid: ALICE.uid,
      type: 'system',
      event: 'groupCreated',
      createdAt: 100,
    },
  };
  for (const [uid, entry] of Object.entries(entries)) {
    data[`chatMembers/${groupId}/${uid}`] = {
      role: entry.role ?? 'member',
      joinedAt: entry.joinedAt,
      ...(entry.leftAt === undefined ? {} : { leftAt: entry.leftAt }),
    };
    data[`conversations/${uid}/${groupId}`] = {
      lastMessageId: 'm1',
      lastMessage: '',
      lastMessageType: 'system',
      lastSenderUid: ALICE.uid,
      updatedAt: 100,
      unreadCount: 0,
      name: GROUP_NAME,
    };
  }
  await seed(data);
}

/** W23 exatamente como o app (`leaveGroup`): membros lidos, promoção calculada pelo app. */
async function appW23(leaving: TestUser, messageId = 'm9') {
  const stored = (await readRaw(`chatMembers/${G}`)) as Record<
    string,
    EntrySeed
  >;
  const members = Object.entries(stored).map(([id, entry]) => ({
    id,
    role: entry.role ?? 'member',
    joinedAt: entry.joinedAt,
    leftAt: entry.leftAt,
  }));
  const outcome = leaveOutcome(members, leaving.uid);
  return buildLeaveGroupUpdate({
    groupId: G,
    messageId,
    myUid: leaving.uid,
    otherActiveUids: otherActiveUids(members, leaving.uid),
    nextAdminUid:
      outcome.kind === 'lastAdmin' ? outcome.nextAdminUid : undefined,
  });
}

/** W2 do app: nome, perfil público, índice de e-mail e a cópia nos grupos ativos. */
const appW2 = (
  user: TestUser,
  name: string,
  activeGroupIds: readonly string[],
) => ({
  [`users/${user.uid}/name`]: name,
  [`publicProfiles/${user.uid}/name`]: name,
  [`publicProfiles/${user.uid}/updatedAt`]: { '.sv': 'timestamp' },
  [`userEmails/${emailKey(user.email)}`]: user.uid,
  ...groupNameCopiesUpdate(user.uid, activeGroupIds, name),
});

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-teams' });
  const rules = readFileSync(
    new URL('../database.rules.json', import.meta.url),
    'utf8',
  );
  const response = await fetch(
    `http://${EMULATOR_HOST}/.settings/rules.json?ns=${NAMESPACE}`,
    {
      method: 'PUT',
      headers: { Authorization: 'Bearer owner' },
      body: rules,
    },
  );
  assert.equal(
    response.ok,
    true,
    `falha ao carregar database.rules.json: ${await response.text()}`,
  );
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.database(DB_URL).ref().set(null);
  });
  await seedPeople();
});

describe('criar grupo (W20 do app, FR-GRP-001)', () => {
  it('should accept the app W20 with 2 contacts', async () => {
    await assertSucceeds(
      db(ALICE)
        .ref()
        .update(appW20([BOB, CAROL])),
    );
    assert.equal(await readRaw(`chatMembers/${G}/${ALICE.uid}/role`), 'admin');
    assert.equal(await readRaw(`conversations/${BOB.uid}/${G}/unreadCount`), 1);
  });

  it('should accept the app W20 with 19 contacts (creator + 19 = 20 members)', async () => {
    const nineteen = [BOB, CAROL, ...EXTRA_CONTACTS];
    assert.equal(nineteen.length, 19);
    await assertSucceeds(db(ALICE).ref().update(appW20(nineteen)));
    const entries = (await readRaw(`chatMembers/${G}`)) as Record<
      string,
      unknown
    >;
    assert.equal(Object.keys(entries).length, 20);
  });

  it('should accept a member without the name copy (public name not read yet)', async () => {
    const changes = buildCreateGroupUpdate({
      groupId: G,
      messageId: 'm0',
      myUid: ALICE.uid,
      myName: ALICE.name,
      name: GROUP_NAME,
      members: [{ uid: BOB.uid }, { uid: CAROL.uid, name: CAROL.name }],
    });
    await assertSucceeds(db(ALICE).ref().update(changes));
  });

  it('should reject the app W20 with a contact I blocked', async () => {
    await seed({
      [`blocks/${ALICE.uid}/${DAN.uid}`]: {
        name: DAN.name,
        email: DAN.email,
        createdAt: 1,
      },
    });
    await assertFails(
      db(ALICE)
        .ref()
        .update(appW20([BOB, DAN])),
    );
  });

  it('should reject the app W20 with a contact who blocked me', async () => {
    await seed({
      [`blocks/${DAN.uid}/${ALICE.uid}`]: {
        name: ALICE.name,
        email: ALICE.email,
        createdAt: 1,
      },
    });
    await assertFails(
      db(ALICE)
        .ref()
        .update(appW20([BOB, DAN])),
    );
  });

  it('should reject the app W20 with a contact on one side only', async () => {
    await seed({ [`contacts/${DAN.uid}/${ALICE.uid}`]: null });
    await assertFails(
      db(ALICE)
        .ref()
        .update(appW20([BOB, DAN])),
    );
  });

  it('should reject the app W20 when my name copy is stale', async () => {
    const changes = buildCreateGroupUpdate({
      groupId: G,
      messageId: 'm0',
      myUid: ALICE.uid,
      myName: 'Alice Antiga',
      name: GROUP_NAME,
      members: [{ uid: BOB.uid }, { uid: CAROL.uid }],
    });
    await assertFails(db(ALICE).ref().update(changes));
  });
});

describe('sair (W23 do app, FR-GRP-003, BR-GRP-005)', () => {
  it('should let a member who is not an admin leave', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await assertSucceeds(
      db(BOB)
        .ref()
        .update(await appW23(BOB)),
    );
    assert.equal(
      typeof (await readRaw(`chatMembers/${G}/${BOB.uid}/leftAt`)),
      'number',
    );
  });

  it('should let an admin leave without promotion when another admin is active', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { role: 'admin', joinedAt: 150 },
      carol: { joinedAt: 120 },
    });
    const changes = await appW23(ALICE);
    assert.equal(
      Object.keys(changes).some(path => path.endsWith('/role')),
      false,
    );
    await assertSucceeds(db(ALICE).ref().update(changes));
    assert.equal(await readRaw(`chatMembers/${G}/${CAROL.uid}/role`), 'member');
  });

  it('should let the last admin leave promoting the active member with the smallest joinedAt, with no adminPromoted', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 300 },
      carol: { joinedAt: 200 },
      dan: { joinedAt: 50, leftAt: 60 },
    });
    const changes = await appW23(ALICE);
    await assertSucceeds(db(ALICE).ref().update(changes));
    assert.equal(await readRaw(`chatMembers/${G}/${CAROL.uid}/role`), 'admin');
    assert.equal(await readRaw(`chatMembers/${G}/${BOB.uid}/role`), 'member');
    const messages = (await readRaw(`messages/${G}`)) as Record<
      string,
      { event?: string }
    >;
    assert.equal(
      Object.values(messages).some(
        message => message.event === 'adminPromoted',
      ),
      false,
    );
  });

  it('should let the last active member leave writing only their own lines', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100, leftAt: 150 },
      bob: { role: 'admin', joinedAt: 100 },
    });
    const changes = await appW23(BOB);
    assert.equal(
      Object.keys(changes).every(path => !path.includes(ALICE.uid)),
      true,
    );
    await assertSucceeds(db(BOB).ref().update(changes));
  });

  it('should let a member leave when their own summary is missing', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await seed({ [`conversations/${BOB.uid}/${G}`]: null });
    await assertSucceeds(db(BOB).ref().update(await appW23(BOB)));
  });

  it('should reject W23 from someone who already left', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100, leftAt: 150 },
      carol: { joinedAt: 100 },
    });
    const changes = buildLeaveGroupUpdate({
      groupId: G,
      messageId: 'm9',
      myUid: BOB.uid,
      otherActiveUids: [ALICE.uid, CAROL.uid],
    });
    await assertFails(db(BOB).ref().update(changes));
  });
});

describe('cópia do nome nos grupos (W2 do app, BR-PRF-006)', () => {
  it('should accept W2 with my name copy in 2 active groups', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await seedGroup(
      {
        alice: { role: 'admin', joinedAt: 100 },
        bob: { joinedAt: 100 },
        carol: { joinedAt: 100 },
      },
      G2,
    );
    await assertSucceeds(
      db(BOB)
        .ref()
        .update(appW2(BOB, 'Bob Lima', [G, G2])),
    );
    assert.equal(await readRaw(`chatMembers/${G}/${BOB.uid}/name`), 'Bob Lima');
    assert.equal(
      await readRaw(`chatMembers/${G2}/${BOB.uid}/name`),
      'Bob Lima',
    );
  });

  it('should reject the whole W2 when it includes a group without my entry', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await seedGroup(
      {
        alice: { role: 'admin', joinedAt: 100 },
        carol: { joinedAt: 100 },
        dan: { joinedAt: 100 },
      },
      G2,
    );
    await assertFails(
      db(BOB)
        .ref()
        .update(appW2(BOB, 'Bob Lima', [G, G2])),
    );
    assert.equal(await readRaw(`users/${BOB.uid}/name`), BOB.name);
  });
});

describe('Dados do grupo (leituras, Q-DM-8 = B, Q-DM-10 = A)', () => {
  it('should let an active member read chats/g and chatMembers/g', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await assertSucceeds(db(BOB).ref(`chats/${G}`).get());
    await assertSucceeds(db(BOB).ref(`chatMembers/${G}`).get());
  });

  it('should let someone who left read chats/g and their own entry, but not the member list', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { joinedAt: 100, leftAt: 150 },
      carol: { joinedAt: 100 },
    });
    await assertSucceeds(db(BOB).ref(`chats/${G}`).get());
    await assertSucceeds(db(BOB).ref(`chatMembers/${G}/${BOB.uid}`).get());
    await assertFails(db(BOB).ref(`chatMembers/${G}`).get());
  });
});
