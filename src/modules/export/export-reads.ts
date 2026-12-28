// Leituras do W31 (STEP-DEL-03): só `get`, nenhum listener, nenhuma gravação.
// Nunca lê `attachments`: a imagem vai só pela miniatura (Q-DEL-5 = B).

import {
  endAt,
  get,
  limitToLast,
  orderByChild,
  query,
  ref,
  startAt,
  type QueryConstraint,
} from 'firebase/database';
import type { z } from 'zod';
import { db } from '../../config/firebase';
import {
  EXPORT_PAGE_SIZE,
  LEFT_GROUP_MESSAGE_LIMIT,
  readAllPages,
  type ExportCancellation,
  type FetchedPage,
} from '../../lib/data-export';
import { isPermissionDenied } from '../../lib/errors';
import { parseList, type WithId } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { MessageSchema, type Message } from '../chat/chat.schema';
import { PublicProfileSchema } from '../profile/profile.schema';

/** Sem conexão o `get()` não falha sozinho: desiste depois deste tempo. */
export const EXPORT_READ_TIMEOUT_MS = 10000;

/** Valor de um caminho (`null` se não existe). Falha ou demora = erro da geração. */
export async function readValue(path: string): Promise<unknown> {
  const snapshot = await withTimeout(
    get(ref(db, path)),
    EXPORT_READ_TIMEOUT_MS,
  );
  return snapshot.val();
}

/** Como `readValue`, mas uma leitura negada pela regra vale `null` (ex.: perfil de quem não é mais contato). */
export async function readValueIfAllowed(path: string): Promise<unknown> {
  try {
    return await readValue(path);
  } catch (error) {
    if (isPermissionDenied(error)) {
      return null;
    }
    throw error;
  }
}

/** Um nó `{ [id]: item }` como lista; itens fora do formato ficam de fora (como nas telas). */
export function toEntries<S extends z.ZodType<Record<string, unknown>>>(
  value: unknown,
  schema: S,
): WithId<z.infer<S>>[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  const entries: WithId<z.infer<S>>[] = [];
  for (const [id, item] of Object.entries(value)) {
    const parsed = schema.safeParse(item);
    if (parsed.success) {
      entries.push({ ...parsed.data, id });
    }
  }
  return entries;
}

async function readMessagesPage(
  chatId: string,
  constraints: QueryConstraint[],
): Promise<FetchedPage<Message>> {
  const pageQuery = query(
    ref(db, `messages/${chatId}`),
    orderByChild('createdAt'),
    ...constraints,
  );
  const snapshot = await withTimeout(get(pageQuery), EXPORT_READ_TIMEOUT_MS);
  return {
    messages: parseList(snapshot, MessageSchema),
    fetchedCount: snapshot.size,
  };
}

const beforeCursor = (cursor: Message | undefined): QueryConstraint[] =>
  cursor === undefined ? [] : [endAt(cursor.createdAt, cursor.id)];

/**
 * Histórico 1:1 inteiro depois de `clearedAt` (`createdAt` é inteiro em ms:
 * `+ 1` = "> clearedAt", W19), em páginas de 100.
 */
export function readDirectHistory(
  chatId: string,
  clearedAt: number | undefined,
  cancellation: ExportCancellation,
): Promise<Message[]> {
  const afterCleared =
    clearedAt === undefined ? [] : [startAt(clearedAt + 1)];
  return readAllPages(
    cursor =>
      readMessagesPage(chatId, [
        ...afterCleared,
        ...beforeCursor(cursor),
        limitToLast(EXPORT_PAGE_SIZE),
      ]),
    EXPORT_PAGE_SIZE,
    cancellation,
  );
}

/** Histórico de um grupo ativo: sempre do início da janela (`groupQueryStart`), em páginas de 100. */
export function readActiveGroupHistory(
  groupId: string,
  start: number,
  cancellation: ExportCancellation,
): Promise<Message[]> {
  return readAllPages(
    cursor =>
      readMessagesPage(groupId, [
        startAt(start),
        ...beforeCursor(cursor),
        limitToLast(EXPORT_PAGE_SIZE),
      ]),
    EXPORT_PAGE_SIZE,
    cancellation,
  );
}

/** Grupo de que saí: uma página só, as últimas 100 até a saída (Q-DEL-6 = A). */
export async function readLeftGroupWindow(
  groupId: string,
  start: number,
  leftAt: number,
): Promise<Message[]> {
  const page = await readMessagesPage(groupId, [
    startAt(start),
    endAt(leftAt),
    limitToLast(LEFT_GROUP_MESSAGE_LIMIT),
  ]);
  return [...page.messages];
}

/**
 * Marcadores de exclusão e nomes públicos, cada um lido uma vez por geração
 * (W31: não reler o que já foi lido).
 */
export function createPeopleReader() {
  const markers = new Map<string, Promise<boolean>>();
  const publicNames = new Map<string, Promise<string | undefined>>();

  const isDeleted = (uid: string): Promise<boolean> => {
    let marker = markers.get(uid);
    if (marker === undefined) {
      marker = readValue(`deletedUsers/${uid}`).then(value => value !== null);
      markers.set(uid, marker);
    }
    return marker;
  };

  /** Nome do perfil público (só contatos e pedidos pendentes o leem); negado = sem nome. */
  const publicName = (uid: string): Promise<string | undefined> => {
    let name = publicNames.get(uid);
    if (name === undefined) {
      name = readValueIfAllowed(`publicProfiles/${uid}`).then(value => {
        const parsed = PublicProfileSchema.safeParse(value);
        return parsed.success ? parsed.data.name : undefined;
      });
      publicNames.set(uid, name);
    }
    return name;
  };

  return { isDeleted, publicName };
}

export type PeopleReader = ReturnType<typeof createPeopleReader>;
