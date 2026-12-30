// Premissas da plataforma (data-model §10, rules-tests.md §0, rules-design §39.3): V1, V2, V3, V4, V5, V6, V12 e V15.
// Testam o comportamento das Security Rules do RTDB, não as regras do app: usam
// rules-tests/premises.rules.json num namespace separado do emulador, para não
// interferir com database.rules.test.mts (que roda em paralelo no namespace padrão).
// Rodam SOMENTE no Firebase Emulator (projeto "demo-teams"):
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
const INCREMENT = (delta: number) => ({ '.sv': { increment: delta } });

const NAMESPACE = 'demo-teams-premises';
const EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000';
const DB_URL = `http://${EMULATOR_HOST}?ns=${NAMESPACE}`;

const chatId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);

let env: RulesTestEnvironment;

const db = (uid: string) => env.authenticatedContext(uid).database(DB_URL);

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

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-teams' });
  const rules = readFileSync(new URL('./premises.rules.json', import.meta.url), 'utf8');
  const response = await fetch(`http://${EMULATOR_HOST}/.settings/rules.json?ns=${NAMESPACE}`, {
    method: 'PUT',
    headers: { Authorization: 'Bearer owner' },
    body: rules,
  });
  assert.equal(response.ok, true, `falha ao carregar premises.rules.json: ${await response.text()}`);
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await ctx.database(DB_URL).ref().set(null);
  });
});

describe('V1: increment(1) com a regra newData === data + 1', () => {
  it('should accept increment(1) and see the resolved value, not the marker', async () => {
    await seed({ 'v1Counters/bob/unreadCount': 0 });
    await assertSucceeds(db('alice').ref('v1Counters/bob').update({ unreadCount: INCREMENT(1) }));
    assert.equal(await readRaw('v1Counters/bob/unreadCount'), 1);
  });

  it('should reach 2 after two messages in a row', async () => {
    await seed({ 'v1Counters/bob/unreadCount': 0 });
    await assertSucceeds(db('alice').ref().update({ 'v1Counters/bob/unreadCount': INCREMENT(1) }));
    await assertSucceeds(db('alice').ref().update({ 'v1Counters/bob/unreadCount': INCREMENT(1) }));
    assert.equal(await readRaw('v1Counters/bob/unreadCount'), 2);
  });

  it('should reach 2 after two simultaneous increments', async () => {
    await seed({ 'v1Counters/bob/unreadCount': 0 });
    await Promise.all([
      assertSucceeds(db('alice').ref('v1Counters/bob/unreadCount').set(INCREMENT(1))),
      assertSucceeds(db('carol').ref('v1Counters/bob/unreadCount').set(INCREMENT(1))),
    ]);
    assert.equal(await readRaw('v1Counters/bob/unreadCount'), 2);
  });

  it('should reject increment(2) or a forged literal value', async () => {
    await seed({ 'v1Counters/bob/unreadCount': 3 });
    await assertFails(db('eve').ref('v1Counters/bob/unreadCount').set(INCREMENT(2)));
    await assertFails(db('eve').ref('v1Counters/bob/unreadCount').set(10));
    assert.equal(await readRaw('v1Counters/bob/unreadCount'), 3);
  });

  it('should reject increment(1) when the counter does not exist yet (null + 1)', async () => {
    // Com o contador ausente, data.val() é null e "null + 1" nega. A forma
    // (data.exists() ? data.val() : 0) + 1 resolve (teste seguinte; «UNREAD_OK»).
    await assertFails(db('alice').ref('v1Counters/bob/unreadCount').set(INCREMENT(1)));
  });

  it('should accept the first increment(1) with the guarded rule (data.exists() ? data.val() : 0) + 1', async () => {
    await assertSucceeds(db('alice').ref('v1GuardedCounters/bob/unreadCount').set(INCREMENT(1)));
    await assertSucceeds(db('alice').ref('v1GuardedCounters/bob/unreadCount').set(INCREMENT(1)));
    assert.equal(await readRaw('v1GuardedCounters/bob/unreadCount'), 2);
    await assertFails(db('eve').ref('v1GuardedCounters/bob/unreadCount').set(INCREMENT(2)));
  });
});

describe('V2: forma canônica do chatId 1:1 com auth.uid < outro', () => {
  const write = (uid: string, id: string) => db(uid).ref(`v2Chats/${id}`).set(true);

  it('should accept the canonical id from both participants', async () => {
    await assertSucceeds(write('alice', 'alice_bob'));
    await assertSucceeds(write('bob', 'alice_bob'));
  });

  it('should reject the non-canonical id from both participants', async () => {
    await assertFails(write('alice', 'bob_alice'));
    await assertFails(write('bob', 'bob_alice'));
  });

  it('should order strings like JavaScript (code units: digits < uppercase < lowercase)', async () => {
    const pairs: [string, string][] = [
      ['Zed', 'abc'],
      ['a1', 'aB'],
      ['abc', 'abcd'],
      ['9xY', 'Ab0'],
      ['k3TqP0aZ', 'k3Tq0PaZ'],
    ];
    for (const [a, b] of pairs) {
      const canonical = chatId(a, b);
      const [first, second] = canonical.split('_');
      assert.ok(first && second);
      const reversed = `${second}_${first}`;
      await assertSucceeds(write(a, canonical));
      await assertSucceeds(write(b, canonical));
      await assertFails(write(a, reversed));
      await assertFails(write(b, reversed));
    }
  });

  it('should reject a chat with yourself and ids that do not include you', async () => {
    await assertFails(write('alice', 'alice_alice'));
    await assertFails(write('eve', 'alice_bob'));
    await assertFails(write('alice', 'alicebob'));
  });

  it('should reject a malformed id with more than one underscore', async () => {
    // Sem o guarda !«PEER».contains('_'), «CANONICAL» aceitaria alice_bob_carol
    // (PEER = bob_carol). Mesmo critério de peerUid() em src/lib/keys.ts.
    await assertFails(write('alice', 'alice_bob_carol'));
    await assertFails(write('carol', 'alice_bob_carol'));
    await assertFails(write('alice', 'alice__bob'));
  });
});

describe('V3: null === null para "campo não mudou"', () => {
  it('should let the other participant write the preview when archivedAt is absent', async () => {
    await assertSucceeds(db('bob').ref('v3Summaries/alice/c1').set({ lastMessage: 'Oi' }));
  });

  it('should let the other participant write the preview keeping an existing archivedAt', async () => {
    await seed({ 'v3Summaries/alice/c1': { lastMessage: 'a', archivedAt: 5 } });
    await assertSucceeds(db('bob').ref('v3Summaries/alice/c1').update({ lastMessage: 'Oi' }));
  });

  it('should reject the other participant setting or clearing archivedAt', async () => {
    await assertFails(db('bob').ref('v3Summaries/alice/c1').set({ lastMessage: 'Oi', archivedAt: 1 }));
    await seed({ 'v3Summaries/alice/c1': { lastMessage: 'a', archivedAt: 5 } });
    await assertFails(db('bob').ref('v3Summaries/alice/c1').set({ lastMessage: 'Oi' }));
  });
});

describe('V4: serverTimestamp() igual em todos os caminhos da operação', () => {
  it('should resolve every serverTimestamp() of one update to the same now', async () => {
    await assertSucceeds(db('alice').ref().update({ 'v4A/x': NOW, 'v4B/x': NOW }));
    const [a, b] = await Promise.all([readRaw('v4A/x'), readRaw('v4B/x')]);
    assert.equal(typeof a, 'number');
    assert.equal(a, b);
  });

  it('should reject a client clock value instead of serverTimestamp()', async () => {
    const clientNow = Date.now();
    await assertFails(db('alice').ref().update({ 'v4A/x': clientNow, 'v4B/x': clientNow }));
  });

  it('should reject a path that depends on another path missing from the operation', async () => {
    await assertFails(db('alice').ref('v4B/x').set(NOW));
  });
});

describe('V6: regra de leitura baseada na consulta (query.*)', () => {
  // Resultado no emulador: query.orderByChild, query.limitToLast (inclusive <=) e
  // query.startAt/endAt chegam às regras, mas startAt/endAt só aceitam igualdade
  // (===). Qualquer >, >=, <, <= sobre query.startAt/endAt nega a leitura.
  // Alternativa adotada (data-model §10): startAt === joinedAt e endAt === leftAt.
  const JOINED_AT = 100;
  const LEFT_AT = 300;

  beforeEach(async () => {
    await seed({
      'v6Members/g1/alice': { joinedAt: JOINED_AT },
      'v6Members/g1/bob': { joinedAt: JOINED_AT, leftAt: LEFT_AT },
      'v6Messages/g1': {
        m1: { createdAt: 50 },
        m2: { createdAt: 150 },
        m3: { createdAt: 300 },
        m4: { createdAt: 400 },
      },
      'v6Relational/g1': { m1: { createdAt: 50 }, m2: { createdAt: 150 } },
    });
  });

  const messages = (uid: string) => db(uid).ref('v6Messages/g1').orderByChild('createdAt');

  it('should deny relational comparisons on query.startAt (platform limit)', async () => {
    // Se este teste começar a falhar, a plataforma passou a aceitar >= e o
    // desenho original do data-model §10 voltou a ser possível.
    await assertFails(
      db('alice').ref('v6Relational/g1').orderByChild('createdAt').startAt(100).limitToLast(50).get(),
    );
  });

  it('should allow the first page with startAt equal to joinedAt', async () => {
    const snapshot = await assertSucceeds(messages('alice').startAt(JOINED_AT).limitToLast(50).get());
    assert.deepEqual(Object.keys(snapshot.val() ?? {}), ['m2', 'm3', 'm4']);
  });

  it('should allow paginating with endAt(createdAt, key) while startAt stays at joinedAt', async () => {
    const snapshot = await assertSucceeds(
      messages('alice').startAt(JOINED_AT).endAt(300, 'm3').limitToLast(50).get(),
    );
    assert.deepEqual(Object.keys(snapshot.val() ?? {}), ['m2', 'm3']);
  });

  it('should reject a query that starts before or after joinedAt', async () => {
    await assertFails(messages('alice').startAt(0).limitToLast(50).get());
    await assertFails(messages('alice').startAt(JOINED_AT + 1).limitToLast(50).get());
  });

  it('should reject a query without startAt, with limitToLast above 50 or without limit', async () => {
    await assertFails(messages('alice').limitToLast(50).get());
    await assertFails(messages('alice').startAt(JOINED_AT).limitToLast(51).get());
    await assertFails(messages('alice').startAt(JOINED_AT).get());
  });

  it('should let a member who left read only up to leftAt (endAt === leftAt)', async () => {
    const snapshot = await assertSucceeds(
      messages('bob').startAt(JOINED_AT).endAt(LEFT_AT).limitToLast(50).get(),
    );
    assert.deepEqual(Object.keys(snapshot.val() ?? {}), ['m2', 'm3']);
    await assertFails(messages('bob').startAt(JOINED_AT).limitToLast(50).get());
    await assertFails(messages('bob').startAt(JOINED_AT).endAt(400).limitToLast(50).get());
    // Paginar abaixo de leftAt exige endAt < leftAt, o que a igualdade não permite.
    await assertFails(messages('bob').startAt(JOINED_AT).endAt(150, 'm2').limitToLast(50).get());
  });

  it('should require startAt === clearedAt + 1 after clearing, when it is after joinedAt (W19)', async () => {
    await seed({ 'v6Summaries/alice/g1/clearedAt': 200 });
    const snapshot = await assertSucceeds(messages('alice').startAt(201).limitToLast(50).get());
    assert.deepEqual(Object.keys(snapshot.val() ?? {}), ['m3', 'm4']);
    await assertSucceeds(messages('alice').startAt(201).endAt(300, 'm3').limitToLast(50).get());
    await assertFails(messages('alice').startAt(JOINED_AT).limitToLast(50).get());
    await assertFails(messages('alice').startAt(200).limitToLast(50).get());
  });

  it('should keep startAt === joinedAt when clearedAt is before joinedAt', async () => {
    await seed({ 'v6Summaries/alice/g1/clearedAt': 50 });
    await assertSucceeds(messages('alice').startAt(JOINED_AT).limitToLast(50).get());
    await assertFails(messages('alice').startAt(51).limitToLast(50).get());
  });

  it('should reject a plain read and a non-member', async () => {
    await assertFails(db('alice').ref('v6Messages/g1').get());
    await assertFails(messages('eve').startAt(JOINED_AT).limitToLast(50).get());
  });
});

describe('V5: onDisconnect com lastSeenAt do servidor (STEP-PRS-01)', () => {
  // Resultado no emulador (2026-12-21): a regra estrita `=== now` aceita o
  // onDisconnect com serverTimestamp() e o valor gravado é o horário em que o
  // servidor executa (a queda), não o do registro. Por isso a regra real usa
  // `=== now` (mais forte que o `<= now` do rascunho, que aceitaria data do cliente).
  // As regras valem também na execução: com o marcador de conta excluída gravado
  // depois do registro, o onDisconnect não grava nada.
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  async function waitFor(path: string, done: (value: unknown) => boolean, ms = 3000) {
    const start = Date.now();
    let value = await readRaw(path);
    while (!done(value) && Date.now() - start < ms) {
      await sleep(50);
      value = await readRaw(path);
    }
    return value;
  }

  const lastSeenOf = (value: unknown) => (value as { lastSeenAt?: number } | null)?.lastSeenAt;

  it('should accept onDisconnect with serverTimestamp() under === now and write the disconnect time', async () => {
    const alice = db('alice');
    await assertSucceeds(alice.ref('v5Presence/alice/connections/c1').set(true));
    const registeredAt = Date.now();
    await assertSucceeds(
      alice.ref('v5Presence/alice').onDisconnect().update({ 'connections/c1': null, lastSeenAt: NOW }),
    );
    await sleep(300);
    alice.goOffline();
    const value = await waitFor('v5Presence/alice', v => lastSeenOf(v) !== undefined);
    assert.deepEqual(Object.keys(value as object), ['lastSeenAt']);
    assert.ok((lastSeenOf(value) ?? 0) >= registeredAt + 250, 'lastSeenAt deve ser o horário da queda');
  });

  it('should reject an onDisconnect with a client clock value under === now (but <= now accepts it)', async () => {
    const alice = db('alice');
    await assertFails(alice.ref('v5Presence/alice').onDisconnect().update({ lastSeenAt: Date.now() - 1000 }));
    await assertSucceeds(alice.ref('v5PresenceLe/alice').onDisconnect().update({ lastSeenAt: Date.now() - 1000 }));
  });

  it('should not write when the rule denies at execution time (account marker added after registering)', async () => {
    const alice = db('alice');
    await assertSucceeds(alice.ref('v5Presence/alice').onDisconnect().update({ lastSeenAt: NOW }));
    await seed({ 'v5Dead/alice': true });
    alice.goOffline();
    await sleep(1500);
    assert.equal(await readRaw('v5Presence/alice'), null);
  });

  it('should not write after onDisconnect().cancel()', async () => {
    const alice = db('alice');
    await assertSucceeds(alice.ref('v5Presence/alice').onDisconnect().update({ lastSeenAt: NOW }));
    await alice.ref('v5Presence/alice').onDisconnect().cancel();
    alice.goOffline();
    await sleep(1500);
    assert.equal(await readRaw('v5Presence/alice'), null);
  });

  it('should cancel an open listener as soon as the data its read rule depends on changes', async () => {
    // Base do "deixa de ver na hora" (§9 de presence-and-read-receipts): remover
    // o contato ou desligar a privacidade revoga o listener de presence/{uid}.
    await seed({ 'v5Allowed/alice/bob': true, 'v5Gated/alice': { x: 1 } });
    const bob = db('bob');
    const events: string[] = [];
    bob.ref('v5Gated/alice').on(
      'value',
      () => events.push('value'),
      () => events.push('cancel'),
    );
    await sleep(300);
    await seed({ 'v5Allowed/alice/bob': null });
    const start = Date.now();
    while (!events.includes('cancel') && Date.now() - start < 3000) {
      await sleep(50);
    }
    assert.deepEqual(events, ['value', 'cancel']);
    bob.ref('v5Gated/alice').off();
  });
});

describe('V12: chave calculada a partir de newData/data (DM-15, rules-design §39.3)', () => {
  it('should accept .child(newData.child(x).val()) pointing to an existing node', async () => {
    await seed({ 'v12Targets/ana/p1': true });
    await assertSucceeds(db('bob').ref('v12Refs/bob/p1').set({ owner: 'ana' }));
  });

  it('should deny .child(newData.child(x).val()) pointing to a missing node', async () => {
    await seed({ 'v12Targets/ana/p1': true });
    await assertFails(db('bob').ref('v12Refs/bob/p1').set({ owner: 'carla' }));
  });

  it('should deny without breaking the operation when the computed key is not a string', async () => {
    await seed({ 'v12Targets/ana/p1': true });
    await assertFails(db('bob').ref('v12Refs/bob/p1').set({ owner: 42 }));
    await assertFails(db('bob').ref('v12Refs/bob/p1').set({ owner: true }));
  });

  it('should use .child(data.child(x).val()) on delete: allowed only once the target is gone', async () => {
    await seed({ 'v12Targets/ana/p1': true, 'v12Refs/bob/p1': { owner: 'ana' } });
    await assertFails(db('bob').ref('v12Refs/bob/p1').remove());
    await seed({ 'v12Targets/ana/p1': null });
    await assertSucceeds(db('bob').ref('v12Refs/bob/p1').remove());
  });

  it('should accept deleting a reference that does not exist, thanks to the !data.exists() guard (rules-design §32)', async () => {
    await seed({ 'v12Targets/ana/p1': true });
    await assertSucceeds(db('bob').ref('v12Refs/bob/p1').remove());
  });

  it('should deny that delete without the guard: .child(null) of a missing reference breaks the rule', async () => {
    await seed({ 'v12Targets/ana/p1': true });
    await assertFails(db('bob').ref('v12RefsUnguarded/bob/p1').remove());
  });

  it("should accept .child(a + '_' + b) built from two fields", async () => {
    await seed({ 'v12Keys/scrap_s1': true });
    await assertSucceeds(db('bob').ref('v12Pairs/bob/x').set({ type: 'scrap', id: 's1' }));
    await assertFails(db('bob').ref('v12Pairs/bob/x').set({ type: 'post', id: 's1' }));
  });
});

describe('V15: comparação de strings de ~55 mil caracteres (cópia da prévia na denúncia, rules-design §39.3)', () => {
  const PREVIEW = `data:image/jpeg;base64,${'A'.repeat(54616)}`;

  it('should accept an exact copy of a string at the preview limit', async () => {
    assert.equal(PREVIEW.length, 54639);
    await seed({ 'v15Sources/p1': PREVIEW });
    await assertSucceeds(db('bob').ref('v15Copies/p1').set(PREVIEW));
  });

  it('should deny a copy that differs only in the last character', async () => {
    await seed({ 'v15Sources/p1': PREVIEW });
    await assertFails(db('bob').ref('v15Copies/p1').set(`${PREVIEW.slice(0, -1)}B`));
  });
});
