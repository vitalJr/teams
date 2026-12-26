// STEP-GRP-05 (rules-tests.md §9.3, rules-design §24): prova que as regras
// aceitam os mapas EXATOS que o app grava para adicionar/readmitir (W21),
// remover (W22), renomear (W24) e promover (W25), sem mudança de regra, e que
// as tentativas fora das permissões são negadas. Os mapas vêm de
// src/modules/groups/group.writes.ts. Namespace próprio do emulador
// (demo-teams-groups-admin). Rodam SOMENTE no Firebase Emulator:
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
import {
  buildAddMembersUpdate,
  buildPromoteMemberUpdate,
  buildRemoveMemberUpdate,
  buildRenameGroupUpdate,
} from '../src/modules/groups/group.writes.ts';

const NAMESPACE = 'demo-teams-groups-admin';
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
const ERIN = person('erin', 'Erin');
const FRANK = person('frank', 'Frank');
const EVE = person('eve', 'Eve');
const EVERYONE = [ALICE, BOB, CAROL, DAN, ERIN, FRANK, EVE];

const G = '-Nabc-defGHIJ0123456';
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

/** Perfis; Alice e Bob são contatos (nos dois lados) de todos menos Eve. */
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
  }
  for (const user of [BOB, CAROL, DAN, ERIN, FRANK]) {
    Object.assign(data, contactPair(ALICE, user));
  }
  for (const user of [CAROL, DAN, ERIN, FRANK]) {
    Object.assign(data, contactPair(BOB, user));
  }
  await seed(data);
}

type EntrySeed = {
  role?: 'admin' | 'member';
  joinedAt: number;
  leftAt?: number;
};

/** Alice administradora; Bob e Carol membros (padrão). */
const DEFAULT_GROUP: Record<string, EntrySeed> = {
  alice: { role: 'admin', joinedAt: 100 },
  bob: { joinedAt: 100 },
  carol: { joinedAt: 100 },
};

/** Grupo já existente (regras desligadas), com mensagem m1 e um resumo por entrada. */
async function seedGroup(entries: Record<string, EntrySeed> = DEFAULT_GROUP) {
  const data: Record<string, unknown> = {
    [`chats/${G}`]: { name: GROUP_NAME, createdAt: 100, createdBy: ALICE.uid },
    [`messages/${G}/m1`]: {
      senderUid: ALICE.uid,
      type: 'system',
      event: 'groupCreated',
      createdAt: 100,
    },
  };
  for (const [uid, entry] of Object.entries(entries)) {
    data[`chatMembers/${G}/${uid}`] = {
      role: entry.role ?? 'member',
      joinedAt: entry.joinedAt,
      ...(entry.leftAt === undefined ? {} : { leftAt: entry.leftAt }),
    };
    data[`conversations/${uid}/${G}`] = {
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

/** Os ativos de agora sem `excluded` (como `activeUidsExcept` do app). */
async function activeExcept(...excluded: TestUser[]): Promise<string[]> {
  const stored = (await readRaw(`chatMembers/${G}`)) as Record<
    string,
    EntrySeed
  >;
  const excludedUids = excluded.map(user => user.uid);
  return Object.entries(stored)
    .filter(
      ([uid, entry]) =>
        entry.leftAt === undefined && !excludedUids.includes(uid),
    )
    .map(([uid]) => uid);
}

let messageCounter = 0;
const nextMessageId = () => {
  messageCounter += 1;
  return `m${100 + messageCounter}`;
};

/** W21 como o app: nome do perfil público, prévias para os ativos de antes. */
async function appW21(actor: TestUser, people: readonly TestUser[]) {
  return buildAddMembersUpdate({
    groupId: G,
    myUid: actor.uid,
    groupName: GROUP_NAME,
    people: people.map(user => ({
      uid: user.uid,
      name: user.name,
      messageId: nextMessageId(),
    })),
    otherActiveUids: await activeExcept(actor),
  });
}

async function appW22(actor: TestUser, target: TestUser) {
  return buildRemoveMemberUpdate({
    groupId: G,
    messageId: nextMessageId(),
    myUid: actor.uid,
    targetUid: target.uid,
    otherActiveUids: await activeExcept(actor, target),
  });
}

async function appW24(actor: TestUser, name: string) {
  return buildRenameGroupUpdate({
    groupId: G,
    messageId: nextMessageId(),
    myUid: actor.uid,
    name,
    otherActiveUids: await activeExcept(actor),
  });
}

async function appW25(actor: TestUser, target: TestUser) {
  return buildPromoteMemberUpdate({
    groupId: G,
    messageId: nextMessageId(),
    myUid: actor.uid,
    targetUid: target.uid,
    otherActiveUids: await activeExcept(actor, target),
  });
}

/** W12 (texto) escrito à mão, igual ao `buildGroupSendUpdate` do app. */
function w12(sender: TestUser, recipients: readonly string[]) {
  const messageId = nextMessageId();
  const changes: Record<string, unknown> = {
    [`messages/${G}/${messageId}`]: {
      type: 'text',
      senderUid: sender.uid,
      text: 'Oi',
      createdAt: { '.sv': 'timestamp' },
    },
  };
  const preview = (owner: string) => {
    const summary = `conversations/${owner}/${G}`;
    changes[`${summary}/lastMessageId`] = messageId;
    changes[`${summary}/lastMessage`] = 'Oi';
    changes[`${summary}/lastMessageType`] = 'text';
    changes[`${summary}/lastSenderUid`] = sender.uid;
    changes[`${summary}/updatedAt`] = { '.sv': 'timestamp' };
  };
  preview(sender.uid);
  changes[`conversations/${sender.uid}/${G}/unreadCount`] = 0;
  for (const recipient of recipients) {
    preview(recipient);
    changes[`conversations/${recipient}/${G}/unreadCount`] = {
      '.sv': { increment: 1 },
    };
  }
  return changes;
}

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

describe('adicionar e readmitir (W21 do app, FR-GRP-002)', () => {
  it('should accept adding one contact', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
    assert.equal(await readRaw(`chatMembers/${G}/${DAN.uid}/role`), 'member');
    assert.equal(await readRaw(`conversations/${DAN.uid}/${G}/name`), GROUP_NAME);
    assert.equal(await readRaw(`conversations/${DAN.uid}/${G}/unreadCount`), 1);
    assert.equal(await readRaw(`conversations/${BOB.uid}/${G}/unreadCount`), 1);
  });

  it('should accept adding three contacts at once, previews pointing to the last message', async () => {
    await seedGroup();
    const changes = await appW21(ALICE, [DAN, ERIN, FRANK]);
    await assertSucceeds(db(ALICE).ref().update(changes));
    const lastId = await readRaw(`conversations/${BOB.uid}/${G}/lastMessageId`);
    assert.equal(
      await readRaw(`conversations/${FRANK.uid}/${G}/lastMessageId`),
      lastId,
    );
    const messages = (await readRaw(`messages/${G}`)) as Record<
      string,
      { event?: string }
    >;
    assert.equal(
      Object.values(messages).filter(message => message.event === 'memberAdded')
        .length,
      3,
    );
  });

  it('should readmit a former admin who left as a member, with a new joinedAt and no leftAt', async () => {
    await seedGroup({
      ...DEFAULT_GROUP,
      dan: { role: 'admin', joinedAt: 50, leftAt: 150 },
    });
    await assertSucceeds(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
    const entry = (await readRaw(`chatMembers/${G}/${DAN.uid}`)) as EntrySeed;
    assert.equal(entry.role, 'member');
    assert.equal(entry.leftAt, undefined);
    assert.ok(entry.joinedAt > 150);
  });

  it('should reject adding a non contact', async () => {
    await seedGroup();
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [EVE])));
  });

  it('should reject adding a contact on one side only', async () => {
    await seedGroup();
    await seed({ [`contacts/${DAN.uid}/${ALICE.uid}`]: null });
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
  });

  it('should reject adding someone I blocked', async () => {
    await seedGroup();
    await seed({
      [`blocks/${ALICE.uid}/${DAN.uid}`]: {
        name: DAN.name,
        email: DAN.email,
        createdAt: 1,
      },
    });
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
  });

  it('should reject adding someone who blocked me', async () => {
    await seedGroup();
    await seed({
      [`blocks/${DAN.uid}/${ALICE.uid}`]: {
        name: ALICE.name,
        email: ALICE.email,
        createdAt: 1,
      },
    });
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
  });

  it('should reject adding a deleted account', async () => {
    await seedGroup();
    await seed({ [`deletedUsers/${DAN.uid}`]: { deletedAt: 1 } });
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
  });

  it('should reject adding someone who is already active', async () => {
    await seedGroup();
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [BOB])));
  });

  it('should reject adding by a member who is not an admin', async () => {
    await seedGroup();
    await assertFails(db(BOB).ref().update(await appW21(BOB, [DAN])));
  });

  it('should reject adding by an admin who already left', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100, leftAt: 150 },
      bob: { role: 'admin', joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    await assertFails(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
  });

  it('should not let the readmitted member read messages from before the new entry (query and by id)', async () => {
    await seedGroup({
      ...DEFAULT_GROUP,
      dan: { joinedAt: 50, leftAt: 150 },
    });
    await assertSucceeds(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
    const joinedAt = (await readRaw(
      `chatMembers/${G}/${DAN.uid}/joinedAt`,
    )) as number;
    const messages = db(DAN).ref(`messages/${G}`).orderByChild('createdAt');
    await assertFails(messages.startAt(50).limitToLast(50).get());
    await assertSucceeds(messages.startAt(joinedAt).limitToLast(50).get());
    await assertFails(db(DAN).ref(`messages/${G}/m1`).get());
  });
});

describe('remover (W22 do app, BR-GRP-016)', () => {
  it('should accept the removal, giving the removed member the preview of it', async () => {
    await seedGroup();
    const changes = await appW22(ALICE, CAROL);
    await assertSucceeds(db(ALICE).ref().update(changes));
    assert.equal(
      typeof (await readRaw(`chatMembers/${G}/${CAROL.uid}/leftAt`)),
      'number',
    );
    assert.equal(
      await readRaw(`conversations/${CAROL.uid}/${G}/unreadCount`),
      1,
    );
  });

  it('should accept removing down to 1 active member', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW22(ALICE, CAROL)));
    await assertSucceeds(db(ALICE).ref().update(await appW22(ALICE, BOB)));
  });

  it('should reject removing someone who already left', async () => {
    await seedGroup({ ...DEFAULT_GROUP, dan: { joinedAt: 50, leftAt: 150 } });
    const changes = buildRemoveMemberUpdate({
      groupId: G,
      messageId: nextMessageId(),
      myUid: ALICE.uid,
      targetUid: DAN.uid,
      otherActiveUids: [BOB.uid, CAROL.uid],
    });
    await assertFails(db(ALICE).ref().update(changes));
    // Sem o resumo de quem saiu: só a regra de `leftAt`/`memberRemoved` decide.
    const withoutLeftSummary = Object.fromEntries(
      Object.entries(changes).filter(
        ([path]) => !path.startsWith(`conversations/${DAN.uid}/`),
      ),
    );
    await assertFails(db(ALICE).ref().update(withoutLeftSummary));
    const onlyTheMessage = Object.fromEntries(
      Object.entries(changes).filter(
        ([path]) =>
          path.startsWith(`messages/${G}/`) ||
          path.startsWith(`conversations/${ALICE.uid}/`),
      ),
    );
    await assertFails(db(ALICE).ref().update(onlyTheMessage));
  });

  it('should reject removing by a member who is not an admin', async () => {
    await seedGroup();
    await assertFails(db(BOB).ref().update(await appW22(BOB, CAROL)));
  });

  it('should reject the second of two admins removing each other', async () => {
    await seedGroup({
      alice: { role: 'admin', joinedAt: 100 },
      bob: { role: 'admin', joinedAt: 100 },
      carol: { joinedAt: 100 },
    });
    const bobRemovesAlice = await appW22(BOB, ALICE);
    const aliceRemovesBob = await appW22(ALICE, BOB);
    await assertSucceeds(db(BOB).ref().update(bobRemovesAlice));
    await assertFails(db(ALICE).ref().update(aliceRemovesBob));
  });

  it('should reject any write to the removed member summary after the removal', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW22(ALICE, CAROL)));
    await assertFails(
      db(BOB)
        .ref()
        .update(w12(BOB, [ALICE.uid, CAROL.uid])),
    );
    await assertSucceeds(
      db(BOB)
        .ref()
        .update(w12(BOB, [ALICE.uid])),
    );
  });

  it('should reject a message from the removed member', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW22(ALICE, CAROL)));
    await assertFails(
      db(CAROL)
        .ref()
        .update(w12(CAROL, [ALICE.uid, BOB.uid])),
    );
  });
});

describe('renomear (W24 do app, FR-GRP-006, BR-GRP-008)', () => {
  it('should accept the rename with the name in chats, in the message and in every active summary', async () => {
    await seedGroup({ ...DEFAULT_GROUP, dan: { joinedAt: 50, leftAt: 150 } });
    await assertSucceeds(
      db(ALICE).ref().update(await appW24(ALICE, 'Projeto 2027')),
    );
    assert.equal(await readRaw(`chats/${G}/name`), 'Projeto 2027');
    assert.equal(
      await readRaw(`conversations/${BOB.uid}/${G}/name`),
      'Projeto 2027',
    );
    assert.equal(await readRaw(`conversations/${DAN.uid}/${G}/name`), GROUP_NAME);
  });

  it('should reject the same name', async () => {
    await seedGroup();
    await assertFails(db(ALICE).ref().update(await appW24(ALICE, GROUP_NAME)));
  });

  it('should reject a name with spaces around it', async () => {
    await seedGroup();
    await assertFails(db(ALICE).ref().update(await appW24(ALICE, ' Novo ')));
  });

  it('should reject a 61 character name', async () => {
    await seedGroup();
    await assertFails(
      db(ALICE).ref().update(await appW24(ALICE, 'a'.repeat(61))),
    );
  });

  it('should accept a 60 character name', async () => {
    await seedGroup();
    await assertSucceeds(
      db(ALICE).ref().update(await appW24(ALICE, 'a'.repeat(60))),
    );
  });

  it('should reject the rename by a member who is not an admin', async () => {
    await seedGroup();
    await assertFails(db(BOB).ref().update(await appW24(BOB, 'Outro')));
  });
});

describe('promover (W25 do app, FR-GRP-007, BR-GRP-012)', () => {
  it('should accept promoting an active member', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW25(ALICE, BOB)));
    assert.equal(await readRaw(`chatMembers/${G}/${BOB.uid}/role`), 'admin');
  });

  it('should let the promoted member act as an admin', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW25(ALICE, BOB)));
    await assertSucceeds(db(BOB).ref().update(await appW21(BOB, [DAN])));
  });

  it('should reject promoting someone who is already an admin', async () => {
    await seedGroup({ ...DEFAULT_GROUP, bob: { role: 'admin', joinedAt: 100 } });
    await assertFails(db(ALICE).ref().update(await appW25(ALICE, BOB)));
  });

  it('should reject promoting someone who left', async () => {
    await seedGroup({ ...DEFAULT_GROUP, dan: { joinedAt: 50, leftAt: 150 } });
    await assertFails(db(ALICE).ref().update(await appW25(ALICE, DAN)));
  });

  it('should reject promoting by a member who is not an admin', async () => {
    await seedGroup();
    await assertFails(db(BOB).ref().update(await appW25(BOB, CAROL)));
  });

  it('should reject demoting an admin', async () => {
    await seedGroup({ ...DEFAULT_GROUP, bob: { role: 'admin', joinedAt: 100 } });
    await assertFails(
      db(ALICE).ref(`chatMembers/${G}/${BOB.uid}/role`).set('member'),
    );
    await assertFails(
      db(BOB).ref(`chatMembers/${G}/${BOB.uid}/role`).set('member'),
    );
  });

  it('should accept promoting without adminPromoted (accepted limitation G12)', async () => {
    await seedGroup();
    await assertSucceeds(
      db(ALICE).ref(`chatMembers/${G}/${BOB.uid}/role`).set('admin'),
    );
  });
});

describe('mensagens de sistema de W21–W25 (BR-MSG-007)', () => {
  async function systemMessageIds(): Promise<string[]> {
    const messages = (await readRaw(`messages/${G}`)) as Record<
      string,
      { event?: string }
    >;
    return Object.entries(messages)
      .filter(([messageId, message]) => messageId !== 'm1' && message.event)
      .map(([messageId]) => messageId);
  }

  it('should reject deletedAt or an edit on each of them', async () => {
    await seedGroup();
    await assertSucceeds(db(ALICE).ref().update(await appW21(ALICE, [DAN])));
    await assertSucceeds(db(ALICE).ref().update(await appW22(ALICE, CAROL)));
    await assertSucceeds(db(ALICE).ref().update(await appW24(ALICE, 'Novo')));
    await assertSucceeds(db(ALICE).ref().update(await appW25(ALICE, BOB)));
    const messageIds = await systemMessageIds();
    assert.equal(messageIds.length, 4);
    for (const messageId of messageIds) {
      const path = `messages/${G}/${messageId}`;
      await assertFails(
        db(ALICE)
          .ref()
          .update({ [`${path}/deletedAt`]: { '.sv': 'timestamp' } }),
      );
      await assertFails(
        db(ALICE)
          .ref()
          .update({
            [`${path}/text`]: 'editado',
            [`${path}/editedAt`]: { '.sv': 'timestamp' },
          }),
      );
    }
  });
});
