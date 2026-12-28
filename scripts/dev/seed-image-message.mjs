#!/usr/bin/env node
// SÓ PARA DESENVOLVIMENTO (STEP-ATT-01). Não faz parte do app.
//
// Grava uma mensagem de imagem falsa no Firebase Emulator, no formato do W13
// (write-sets): messages/{chatId}/{id} com a miniatura e as dimensões,
// attachments/{chatId}/{id} com a imagem completa e o resumo das duas pessoas
// em conversations/. Serve para testar o recebimento de imagens antes do
// STEP-ATT-02 (envio pelo app).
//
// Só fala com o emulador (http://<host>:9000, credencial "owner" do emulador),
// nunca com o projeto real. Precisa do macOS (`sips` reduz e converte a foto).
//
// Pré-requisitos:
//   1. `npx firebase emulators:start --only auth,database --project demo-teams`
//      (ou o mesmo comando que você já usa para o app);
//   2. `USE_FIREBASE_EMULATOR = true` em src/config/firebase.config.ts;
//   3. duas contas de teste criadas no app, que já são contatos.
//      Os uids aparecem em http://127.0.0.1:9000/users.json?ns=teams-fc3ac
//
// Uso:
//   node scripts/dev/seed-image-message.mjs --from <uid> --to <uid> [opções]
//
// Opções:
//   --photo <arquivo>   foto de origem (padrão: scripts/dev/fixtures/sample-photo.jpg)
//   --caption <texto>   legenda (padrão: sem legenda)
//   --no-attachment     não grava a imagem completa (testa o erro de download)
//   --invalid-image     miniatura fora do formato ("Mensagem não suportada…")
//   --broken-thumbnail  miniatura no formato certo que não abre (moldura neutra)
//   --host <host:porta> emulador do Database (padrão: 127.0.0.1:9000)
//   --namespace <ns>    banco do emulador (padrão: teams-fc3ac, o do app)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const DATA_URL_PREFIX = 'data:image/jpeg;base64,';
const FULL_MAX_SIDE = 1024;
const FULL_MAX_LENGTH = 200000;
const THUMBNAIL_MAX_SIDE = 64;
const THUMBNAIL_MAX_LENGTH = 6000;
const QUALITIES = [80, 65, 50, 35, 20, 10];

const { values: options } = parseArgs({
  options: {
    from: { type: 'string' },
    to: { type: 'string' },
    photo: { type: 'string', default: 'scripts/dev/fixtures/sample-photo.jpg' },
    caption: { type: 'string', default: '' },
    'no-attachment': { type: 'boolean', default: false },
    'invalid-image': { type: 'boolean', default: false },
    'broken-thumbnail': { type: 'boolean', default: false },
    host: { type: 'string', default: '127.0.0.1:9000' },
    namespace: { type: 'string', default: 'teams-fc3ac' },
  },
});

if (!options.from || !options.to || options.from === options.to) {
  console.error('Informe dois uids diferentes: --from <uid> --to <uid>');
  process.exit(1);
}
if (options.host.includes('firebaseio.com')) {
  console.error('Este script só grava no emulador.');
  process.exit(1);
}

/** Converte a foto em JPEG com o lado maior `maxSide`, até caber no limite. */
function jpegDataUrl(photoPath, maxSide, maxLength, workDir) {
  for (const quality of QUALITIES) {
    const output = join(workDir, `out-${maxSide}-${quality}.jpg`);
    execFileSync('sips', [
      '-s', 'format', 'jpeg',
      '-s', 'formatOptions', String(quality),
      '-Z', String(maxSide),
      photoPath,
      '--out', output,
    ], { stdio: 'ignore' });
    const dataUrl = DATA_URL_PREFIX + readFileSync(output).toString('base64');
    if (dataUrl.length <= maxLength) {
      return { dataUrl, output };
    }
  }
  throw new Error(`A foto não coube em ${maxLength} caracteres; use outra.`);
}

function pixelSize(imagePath) {
  const info = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', imagePath])
    .toString();
  const width = Number(info.match(/pixelWidth: (\d+)/)?.[1]);
  const height = Number(info.match(/pixelHeight: (\d+)/)?.[1]);
  return { width, height };
}

const baseUrl = `http://${options.host}`;
const headers = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

async function readPath(path) {
  const response = await fetch(`${baseUrl}/${path}.json?ns=${options.namespace}`, { headers });
  if (!response.ok) {
    throw new Error(`Leitura de ${path} falhou: ${response.status}`);
  }
  return response.json();
}

async function main() {
  const { from, to, caption } = options;
  const chatId = [from, to].sort().join('_');
  const messageId = `seed${Date.now().toString(36)}`;
  const workDir = mkdtempSync(join(tmpdir(), 'seed-image-'));

  try {
    const full = jpegDataUrl(options.photo, FULL_MAX_SIDE, FULL_MAX_LENGTH, workDir);
    const thumbnail = jpegDataUrl(
      options.photo,
      THUMBNAIL_MAX_SIDE,
      THUMBNAIL_MAX_LENGTH,
      workDir,
    );
    const { width, height } = pixelSize(full.output);

    let thumbnailUrl = thumbnail.dataUrl;
    if (options['invalid-image']) {
      thumbnailUrl = 'data:image/png;base64,AAAA';
    } else if (options['broken-thumbnail']) {
      thumbnailUrl = `${DATA_URL_PREFIX}AAAA`;
    }

    const [sender, receiver, receiverSummary] = await Promise.all([
      readPath(`users/${from}`),
      readPath(`users/${to}`),
      readPath(`conversations/${to}/${chatId}`),
    ]);
    if (sender === null || receiver === null) {
      throw new Error('Os dois uids precisam ter perfil em users/.');
    }

    const now = { '.sv': 'timestamp' };
    const summary = {
      lastMessageId: messageId,
      lastMessage: caption,
      lastMessageType: 'image',
      lastSenderUid: from,
      updatedAt: now,
    };
    const message = {
      type: 'image',
      senderUid: from,
      image: { thumbnail: thumbnailUrl, width, height },
      createdAt: now,
      ...(caption === '' ? {} : { text: caption }),
    };
    const update = {
      [`messages/${chatId}/${messageId}`]: message,
      [`conversations/${from}/${chatId}`]: {
        ...summary,
        unreadCount: 0,
        name: receiver.name,
        email: receiver.email,
      },
      [`conversations/${to}/${chatId}`]: {
        ...summary,
        unreadCount: (receiverSummary?.unreadCount ?? 0) + 1,
        name: sender.name,
        email: sender.email,
      },
    };
    if (!options['no-attachment']) {
      update[`attachments/${chatId}/${messageId}`] = full.dataUrl;
    }

    const response = await fetch(`${baseUrl}/.json?ns=${options.namespace}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(update),
    });
    if (!response.ok) {
      throw new Error(`Gravação falhou: ${response.status} ${await response.text()}`);
    }
    console.info(
      `Imagem ${width}×${height} gravada em messages/${chatId}/${messageId}` +
        (options['no-attachment'] ? ' (sem a imagem completa)' : ''),
    );
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
