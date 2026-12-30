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
import type { Comment, MyCommentRef } from '../../lib/comments';
import { mapWithConcurrency } from '../../lib/concurrency';
import type { Post } from '../../lib/posts';
import type { Scrap, WrittenScrapRef } from '../../lib/scraps';
import { MessageSchema, type Message } from '../chat/chat.schema';
import { PublicProfileSchema } from '../profile/profile.schema';
import { CommentSchema } from '../social/comments.schema';
import { PostPreviewSchema, PostSchema } from '../social/posts.schema';
import { ScrapSchema } from '../social/scraps.schema';
import { parseVisitedAt } from '../social/visits.schema';
import {
  parseApproved,
  parsePending,
  parseTestimonialList,
} from '../social/testimonials.schema';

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

/** Página dos recados: o máximo que a regra de `scraps/{dono}` aceita (W31). */
export const SCRAP_EXPORT_PAGE_SIZE = 50;

async function readScrapsPage(
  ownerUid: string,
  cursor: Scrap | undefined,
): Promise<FetchedPage<Scrap>> {
  const pageQuery = query(
    ref(db, `scraps/${ownerUid}`),
    orderByChild('createdAt'),
    ...(cursor === undefined ? [] : [endAt(cursor.createdAt, cursor.id)]),
    limitToLast(SCRAP_EXPORT_PAGE_SIZE),
  );
  const snapshot = await withTimeout(get(pageQuery), EXPORT_READ_TIMEOUT_MS);
  return {
    messages: parseList(snapshot, ScrapSchema),
    fetchedCount: snapshot.size,
  };
}

/** Recados recebidos no meu perfil, todos, em páginas de 50 (W31 social). */
export function readReceivedScraps(
  myUid: string,
  cancellation: ExportCancellation,
): Promise<Scrap[]> {
  return readAllPages(
    cursor => readScrapsPage(myUid, cursor),
    SCRAP_EXPORT_PAGE_SIZE,
    cancellation,
  );
}

/** Página das minhas postagens: o máximo que a regra de `posts/{autor}` aceita (W31). */
export const POST_EXPORT_PAGE_SIZE = 50;

async function readPostsPage(
  authorUid: string,
  cursor: Post | undefined,
): Promise<FetchedPage<Post>> {
  const pageQuery = query(
    ref(db, `posts/${authorUid}`),
    orderByChild('createdAt'),
    ...(cursor === undefined ? [] : [endAt(cursor.createdAt, cursor.id)]),
    limitToLast(POST_EXPORT_PAGE_SIZE),
  );
  const snapshot = await withTimeout(get(pageQuery), EXPORT_READ_TIMEOUT_MS);
  return {
    messages: parseList(snapshot, PostSchema).map(post => ({ ...post, authorUid })),
    fetchedCount: snapshot.size,
  };
}

/** Minhas postagens, todas, em páginas de 50 (W31 social, STEP-SOC-04). */
export function readMyPosts(
  myUid: string,
  cancellation: ExportCancellation,
): Promise<Post[]> {
  return readAllPages(
    cursor => readPostsPage(myUid, cursor),
    POST_EXPORT_PAGE_SIZE,
    cancellation,
  );
}

/**
 * A prévia de uma postagem minha com foto (por id): "mesmo tratamento das
 * imagens do chat", nunca `postPhotos`. Fora do formato ou ausente = sem prévia.
 */
export async function readMyPostPreview(
  myUid: string,
  postId: string,
): Promise<string | undefined> {
  const parsed = PostPreviewSchema.safeParse(
    await readValue(`postPreviews/${myUid}/${postId}`),
  );
  return parsed.success ? parsed.data.image : undefined;
}

/**
 * Recados que escrevi (`socialOut/me/scraps`), cada um por id: o autor lê o
 * próprio recado mesmo sem ser mais contato. Apagado pelo dono = pular.
 */
export async function readWrittenScraps(
  writtenRefs: readonly WrittenScrapRef[],
): Promise<(Scrap & { ownerUid: string })[]> {
  const scraps = await Promise.all(
    writtenRefs.map(async writtenRef => {
      const parsed = ScrapSchema.safeParse(
        await readValueIfAllowed(
          `scraps/${writtenRef.ownerUid}/${writtenRef.scrapId}`,
        ),
      );
      return parsed.success
        ? [{ ...parsed.data, id: writtenRef.scrapId, ownerUid: writtenRef.ownerUid }]
        : [];
    }),
  );
  return scraps.flat();
}

/** Leituras por id de comentários em andamento ao mesmo tempo (podem ser milhares). */
export const EXPORT_READS_IN_FLIGHT = 50;

/**
 * Comentários que escrevi (`socialOut/me/comments`), cada um por id: o autor
 * lê o próprio mesmo sem ser mais contato. Apagado (ou negado) = pular.
 */
export async function readWrittenComments(
  writtenRefs: readonly MyCommentRef[],
): Promise<(Comment & { postAuthorUid: string })[]> {
  const comments = await mapWithConcurrency(
    writtenRefs,
    EXPORT_READS_IN_FLIGHT,
    async writtenRef => {
      const parsed = CommentSchema.safeParse(
        await readValueIfAllowed(
          `comments/${writtenRef.postAuthorUid}/${writtenRef.postId}/${writtenRef.commentId}`,
        ),
      );
      return parsed.success
        ? [{ ...parsed.data, id: writtenRef.commentId, postAuthorUid: writtenRef.postAuthorUid }]
        : [];
    },
  );
  return comments.flat();
}

/**
 * Visitas que fiz (`socialOut/me/visits`), cada uma por id: o visitante lê a
 * própria sempre. Apagada = pular (STEP-SOC-08, BR-SOC-015).
 */
export async function readMadeVisits(
  myUid: string,
  ownerUids: readonly string[],
): Promise<{ ownerUid: string; visitedAt: number }[]> {
  const visits = await mapWithConcurrency(
    ownerUids,
    EXPORT_READS_IN_FLIGHT,
    async ownerUid => {
      const visitedAt = parseVisitedAt(
        await readValueIfAllowed(`visits/${ownerUid}/${myUid}`),
      );
      return visitedAt === null ? [] : [{ ownerUid, visitedAt }];
    },
  );
  return visits.flat();
}

/** Depoimento no arquivo: os campos comuns e a situação. */
export type ExportTestimonial = {
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: number;
  updatedAt: number;
  status: 'pending' | 'approved';
};

function toExportTestimonial(
  testimonial: Omit<ExportTestimonial, 'status'>,
  status: ExportTestimonial['status'],
): ExportTestimonial {
  return {
    authorUid: testimonial.authorUid,
    authorName: testimonial.authorName,
    text: testimonial.text,
    createdAt: testimonial.createdAt,
    updatedAt: testimonial.updatedAt,
    status,
  };
}

/** W31: os depoimentos recebidos no meu perfil, pendentes e aprovados. */
export async function readReceivedTestimonials(
  myUid: string,
): Promise<ExportTestimonial[]> {
  const [pendingValue, approvedValue] = await Promise.all([
    readValue(`testimonialsPending/${myUid}`),
    readValue(`testimonialsApproved/${myUid}`),
  ]);
  return [
    ...parseTestimonialList(pendingValue, parsePending).map(testimonial =>
      toExportTestimonial(testimonial, 'pending'),
    ),
    ...parseTestimonialList(approvedValue, parseApproved).map(testimonial =>
      toExportTestimonial(testimonial, 'approved'),
    ),
  ];
}

/**
 * W31: o meu depoimento em cada perfil de `socialOut/me/testimonials`, por
 * id (pendente ou aprovado). Inexistente ou negado (ex-contato): pula.
 */
export async function readWrittenTestimonials(
  myUid: string,
  ownerUids: readonly string[],
): Promise<(ExportTestimonial & { ownerUid: string })[]> {
  const testimonials = await Promise.all(
    ownerUids.map(async ownerUid => {
      const [pendingValue, approvedValue] = await Promise.all([
        readValueIfAllowed(`testimonialsPending/${ownerUid}/${myUid}`),
        readValueIfAllowed(`testimonialsApproved/${ownerUid}/${myUid}`),
      ]);
      const pending = parsePending(myUid, pendingValue);
      const approved = parseApproved(myUid, approvedValue);
      const found =
        pending !== null
          ? toExportTestimonial(pending, 'pending')
          : approved !== null
          ? toExportTestimonial(approved, 'approved')
          : null;
      return found === null ? [] : [{ ...found, ownerUid }];
    }),
  );
  return testimonials.flat();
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
