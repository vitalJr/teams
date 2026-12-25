#!/usr/bin/env node
// SÓ PARA DESENVOLVIMENTO (STEP-GRP-03). Não faz parte do app.
//
// Monta um grupo de teste no Firebase Emulator com as mesmas gravações dos
// write-sets (docs/data-model/write-sets.md): W20 (criar), W12 (mensagem de
// outro membro), W21 (adicionar), W22 (remover) e W23 (sair). As telas de
// criar e administrar grupos chegam nos STEP-GRP-04/05; até lá, o teste
// manual do chat do grupo usa este script. Dados falsos, só no emulador.
//
// Recusa rodar sem FIREBASE_DATABASE_EMULATOR_HOST e com um projeto que não
// comece com "demo-" (nunca grava no projeto real).
//
// Pré-requisitos:
//   1. `npx firebase emulators:start --only auth,database --project demo-teams`;
//   2. `USE_FIREBASE_EMULATOR = true` em src/config/firebase.config.ts;
//   3. contas de teste criadas no app (os uids aparecem em
//      http://127.0.0.1:9000/users.json?ns=teams-fc3ac).
//
// Uso (sempre com FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000):
//   node scripts/dev/seed-group.mjs create  --admin <uid> --members <uid,uid> [--name "Equipe"]
//   node scripts/dev/seed-group.mjs message --group <id> --from <uid> [--text "Oi"]
//   node scripts/dev/seed-group.mjs add     --group <id> --admin <uid> --member <uid>
//   node scripts/dev/seed-group.mjs remove  --group <id> --admin <uid> --member <uid>
//   node scripts/dev/seed-group.mjs leave   --group <id> --member <uid>
//
// Opções comuns:
//   --project <id>      projeto do emulador (padrão: GCLOUD_PROJECT ou demo-teams)
//   --namespace <ns>    banco do emulador (padrão: teams-fc3ac, o do app)

import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';

const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    admin: { type: 'string' },
    members: { type: 'string' },
    member: { type: 'string' },
    from: { type: 'string' },
    group: { type: 'string' },
    name: { type: 'string', default: 'Grupo de teste' },
    text: { type: 'string', default: 'Oi, grupo!' },
    count: { type: 'string', default: '1' },
    project: { type: 'string', default: process.env.GCLOUD_PROJECT ?? 'demo-teams' },
    namespace: { type: 'string', default: 'teams-fc3ac' },
  },
});

const emulatorHost = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if (emulatorHost === undefined || emulatorHost === '') {
  fail('Defina FIREBASE_DATABASE_EMULATOR_HOST (ex.: 127.0.0.1:9000). Este script só grava no emulador.');
}
if (!options.project.startsWith('demo-')) {
  fail(`O projeto "${options.project}" não começa com "demo-". Este script só grava no emulador.`);
}
if (emulatorHost.includes('firebaseio.com') || emulatorHost.includes('firebasedatabase.app')) {
  fail('FIREBASE_DATABASE_EMULATOR_HOST aponta para o Firebase real.');
}

const baseUrl = `http://${emulatorHost}`;
const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const NOW = { '.sv': 'timestamp' };
const INC = { '.sv': { increment: 1 } };
const ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function required(name) {
  const value = options[name];
  if (value === undefined || value === '') {
    fail(`Falta --${name}.`);
  }
  return value;
}

/** Id de grupo no formato da regra: 20 caracteres de [-A-Za-z0-9], sem "_". */
function newGroupId() {
  return [...randomBytes(20)].map(byte => ID_ALPHABET[byte % ID_ALPHABET.length]).join('');
}

const newMessageId = () => `seed${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;

async function readPath(path) {
  const response = await fetch(`${baseUrl}/${path}.json?ns=${options.namespace}`, { headers });
  if (!response.ok) {
    throw new Error(`Leitura de ${path} falhou: ${response.status}`);
  }
  return response.json();
}

async function writeAll(update) {
  const response = await fetch(`${baseUrl}/.json?ns=${options.namespace}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(update),
  });
  if (!response.ok) {
    throw new Error(`Gravação falhou: ${response.status} ${await response.text()}`);
  }
}

async function userName(uid) {
  const user = await readPath(`users/${uid}`);
  if (user === null || typeof user.name !== 'string') {
    throw new Error(`O uid ${uid} não tem perfil em users/.`);
  }
  return user.name;
}

/** Os uids dos membros ativos (sem `leftAt`). */
async function activeMembers(groupId) {
  const members = (await readPath(`chatMembers/${groupId}`)) ?? {};
  return Object.entries(members)
    .filter(([, entry]) => entry.leftAt === undefined)
    .map(([uid]) => uid);
}

/** Prévia P(m) do resumo (write-sets), com +1 não lida para cada destinatário. */
function previews(groupId, messageId, message, senderUid, recipients) {
  const preview = {
    lastMessageId: messageId,
    lastMessage: message.type === 'text' ? message.text : '',
    lastMessageType: message.type,
    lastSenderUid: senderUid,
    updatedAt: NOW,
  };
  const update = {};
  for (const uid of recipients) {
    for (const [field, value] of Object.entries(preview)) {
      update[`conversations/${uid}/${groupId}/${field}`] = value;
    }
    update[`conversations/${uid}/${groupId}/unreadCount`] = uid === senderUid ? 0 : INC;
  }
  return update;
}

const systemMessage = (senderUid, event, targetUid) => ({
  senderUid,
  type: 'system',
  event,
  ...(targetUid === undefined ? {} : { targetUid }),
  createdAt: NOW,
});

async function create() {
  const admin = required('admin');
  const members = required('members').split(',').map(uid => uid.trim()).filter(Boolean);
  if (members.length < 2 || members.includes(admin)) {
    fail('Informe ao menos 2 membros, sem o admin: --members <uid,uid>.');
  }
  const name = options.name.trim();
  const groupId = newGroupId();
  const messageId = newMessageId();
  const summary = unreadCount => ({
    lastMessageId: messageId,
    lastMessage: '',
    lastMessageType: 'system',
    lastSenderUid: admin,
    updatedAt: NOW,
    unreadCount,
    name,
  });
  const update = {
    [`chats/${groupId}`]: { name, createdAt: NOW, createdBy: admin },
    [`chatMembers/${groupId}/${admin}`]: { role: 'admin', joinedAt: NOW, name: await userName(admin) },
    [`messages/${groupId}/${messageId}`]: systemMessage(admin, 'groupCreated'),
    [`conversations/${admin}/${groupId}`]: summary(0),
  };
  for (const uid of members) {
    update[`chatMembers/${groupId}/${uid}`] = { role: 'member', joinedAt: NOW, name: await userName(uid) };
    update[`conversations/${uid}/${groupId}`] = summary(1);
  }
  await writeAll(update);
  console.info(`Grupo "${name}" criado: ${groupId}`);
}

async function message() {
  const groupId = required('group');
  const from = required('from');
  const active = await activeMembers(groupId);
  if (!active.includes(from)) {
    fail('O autor não é membro ativo do grupo.');
  }
  const count = Math.max(1, Number(options.count) || 1);
  for (let index = 1; index <= count; index += 1) {
    const messageId = newMessageId();
    const text = count === 1 ? options.text : `${options.text} ${index}`;
    const body = { senderUid: from, type: 'text', text, createdAt: NOW };
    await writeAll({
      [`messages/${groupId}/${messageId}`]: body,
      ...previews(groupId, messageId, body, from, active),
    });
  }
  console.info(`${count} mensagem(ns) gravada(s) em messages/${groupId}`);
}

async function addMember() {
  const groupId = required('group');
  const admin = required('admin');
  const member = required('member');
  const active = await activeMembers(groupId);
  if (active.includes(member)) {
    fail('Essa pessoa já é membro ativo.');
  }
  const group = await readPath(`chats/${groupId}`);
  const messageId = newMessageId();
  const body = systemMessage(admin, 'memberAdded', member);
  await writeAll({
    [`chatMembers/${groupId}/${member}`]: { role: 'member', joinedAt: NOW, name: await userName(member) },
    [`messages/${groupId}/${messageId}`]: body,
    ...previews(groupId, messageId, body, admin, [...active, member]),
    [`conversations/${member}/${groupId}/name`]: group.name,
  });
  console.info(`${member} adicionado ao grupo ${groupId}`);
}

async function removeMember() {
  const groupId = required('group');
  const admin = required('admin');
  const member = required('member');
  const active = await activeMembers(groupId);
  const messageId = newMessageId();
  const body = systemMessage(admin, 'memberRemoved', member);
  await writeAll({
    [`chatMembers/${groupId}/${member}/leftAt`]: NOW,
    [`messages/${groupId}/${messageId}`]: body,
    ...previews(groupId, messageId, body, admin, active),
  });
  console.info(`${member} removido do grupo ${groupId}`);
}

async function leave() {
  const groupId = required('group');
  const member = required('member');
  const active = await activeMembers(groupId);
  const messageId = newMessageId();
  const body = systemMessage(member, 'memberLeft', member);
  await writeAll({
    [`chatMembers/${groupId}/${member}/leftAt`]: NOW,
    [`messages/${groupId}/${messageId}`]: body,
    ...previews(groupId, messageId, body, member, active),
  });
  console.info(`${member} saiu do grupo ${groupId}`);
}

const ACTIONS = { create, message, add: addMember, remove: removeMember, leave };
const action = ACTIONS[positionals[0]];
if (action === undefined) {
  fail(`Ação desconhecida. Use uma de: ${Object.keys(ACTIONS).join(', ')}.`);
}
action().catch(error => fail(error.message));
