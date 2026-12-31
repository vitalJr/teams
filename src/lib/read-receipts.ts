// Confirmação de leitura (FR-PRS-003, BR-PRS-004, BR-PRS-006, BR-PRS-008,
// BR-PRS-011, S-PRS-2, S-PRS-5, S-PRS-8, W17, A24). Sem Firebase.

import { isGroupChatId } from './keys';
import { clearMentionMark } from './mentions';

/** No máximo 1 W17 por segundo por chat aberto (S-PRS-8). */
export const READ_WRITE_INTERVAL_MS = 1000;

/** Quem pode ler a minha mensagem: no 1:1 o outro; no grupo, cada outro membro ativo. */
export type ReaderMember = {
  uid: string;
  /** Só no grupo: a entrada atual (BR-PRS-008). */
  joinedAt?: number;
};

/** Resultado do listener de `chatReads/c/{uid}` de um leitor. */
export type ReaderResult =
  | { status: 'loading' }
  /** Negado: o leitor (ou eu) desligou as confirmações, ou o chat ficou somente leitura. */
  | { status: 'denied' }
  /** `lastReadAt` ausente = nada lido ainda. */
  | { status: 'ready'; lastReadAt?: number };

export type ChatReader = ReaderMember & { lastReadAt?: number };

/**
 * Os leitores com o `lastReadAt` de cada um, ou `null` quando não dá para
 * afirmar leitura de ninguém: algum ainda carregando ou negado (no grupo,
 * negado = alguém desligou, então nenhuma ✓✓, BR-PRS-006; D57).
 */
export function combineReaders(
  members: readonly ReaderMember[],
  results: ReadonlyMap<string, ReaderResult>,
): ChatReader[] | null {
  const readers: ChatReader[] = [];
  for (const member of members) {
    const result = results.get(member.uid);
    if (result === undefined || result.status !== 'ready') {
      return null;
    }
    readers.push({ ...member, lastReadAt: result.lastReadAt });
  }
  return readers;
}

/**
 * Minha mensagem de `createdAt` está lida (✓✓)? Contam os leitores que podiam
 * vê-la (no grupo, `joinedAt` ≤ `createdAt`, S-PRS-2); todos precisam ter
 * `lastReadAt` ≥ `createdAt`. Ninguém conta ou sem leitores → não (S-PRS-5).
 */
export function isReadByAll(
  createdAt: number,
  readers: readonly ChatReader[] | null,
): boolean {
  if (readers === null) {
    return false;
  }
  const counted = readers.filter(
    reader => reader.joinedAt === undefined || reader.joinedAt <= createdAt,
  );
  return (
    counted.length > 0 &&
    counted.every(
      reader =>
        reader.lastReadAt !== undefined && reader.lastReadAt >= createdAt,
    )
  );
}

/** Quanto esperar antes do próximo W17, para no máximo 1 por segundo (S-PRS-8). */
export function readWriteDelay(
  lastWriteAt: number | undefined,
  now: number,
): number {
  if (lastWriteAt === undefined) {
    return 0;
  }
  return Math.max(0, lastWriteAt + READ_WRITE_INTERVAL_MS - now);
}

/**
 * W17: zera o meu contador e, em chat em que posso enviar, grava o meu
 * `lastReadAt` do servidor (mesmo com as minhas confirmações desligadas,
 * S-PRS-7). Em chat somente leitura, só o contador (BR-PRS-011).
 */
export function buildMarkAsReadUpdate({
  uid,
  chatId,
  withReadReceipt,
  serverTimestamp,
}: {
  uid: string;
  chatId: string;
  withReadReceipt: boolean;
  serverTimestamp: unknown;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`conversations/${uid}/${chatId}/unreadCount`]: 0,
  };
  // Abrir o grupo tira a marca "@" (BR-MEN-007, W17), também somente leitura.
  if (isGroupChatId(chatId)) {
    Object.assign(changes, clearMentionMark(uid, chatId));
  }
  if (withReadReceipt) {
    changes[`chatReads/${chatId}/${uid}`] = { lastReadAt: serverTimestamp };
  }
  return changes;
}

/** A mais recente mensagem dos outros (o W17 corre de novo quando ela muda). */
export function newestIncomingId(
  messages: readonly { id: string; senderUid: string }[],
  myUid: string,
): string | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message !== undefined && message.senderUid !== myUid) {
      return message.id;
    }
  }
  return undefined;
}

/**
 * Leitores de um grupo: os outros membros ativos com a entrada atual
 * (BR-PRS-008); `undefined` enquanto a lista não chegou.
 */
export function groupReaders(
  entries:
    | readonly { id: string; joinedAt: number; leftAt?: number }[]
    | undefined,
  myUid: string,
): ReaderMember[] | undefined {
  return entries
    ?.filter(entry => entry.leftAt === undefined && entry.id !== myUid)
    .map(entry => ({ uid: entry.id, joinedAt: entry.joinedAt }));
}
