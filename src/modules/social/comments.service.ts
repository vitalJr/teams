import {
  get,
  increment,
  limitToFirst,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  startAt,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import {
  buildCommentDeletion,
  buildCommentWrite,
  buildMyCommentEntryRemoval,
  COMMENT_PAGE_SIZE,
  COMMENT_WRITE_TIMEOUT_MS,
  type Comment,
  type CommentedPost,
  type MyCommentRef,
} from '../../lib/comments';
import { parseList, type Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { CommentSchema, parseMyComments } from './comments.schema';
import { POST_READ_TIMEOUT_MS } from './posts.service';

/** Máximo da consulta de chegadas (a regra aceita `limitToFirst` até 50). */
export const COMMENT_ARRIVALS_LIMIT = 50;

/** Onde uma página começa: o último comentário da página anterior. */
export type CommentCursor = Pick<Comment, 'id' | 'createdAt'>;

const commentsRef = (post: CommentedPost) =>
  ref(db, `comments/${post.authorUid}/${post.id}`);

const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), POST_READ_TIMEOUT_MS);

/**
 * A39: uma página de comentários, mais antigo primeiro, ao vivo (a regra
 * exige `orderByChild('createdAt')` e `limitToFirst` até 50, V11). Sem
 * `cursor`, os primeiros 30 + 1 (o extra diz se há mais); com ele, a partir
 * do cursor (que volta repetido) mais 30 + 1.
 */
export function subscribeCommentPage(
  post: CommentedPost,
  cursor: CommentCursor | null,
  onData: (comments: Comment[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const pageQuery =
    cursor === null
      ? query(
          commentsRef(post),
          orderByChild('createdAt'),
          limitToFirst(COMMENT_PAGE_SIZE + 1),
        )
      : query(
          commentsRef(post),
          orderByChild('createdAt'),
          startAt(cursor.createdAt, cursor.id),
          limitToFirst(COMMENT_PAGE_SIZE + 2),
        );
  return onValue(
    pageQuery,
    snapshot =>
      onData(
        parseList(snapshot, CommentSchema).filter(
          comment => comment.id !== cursor?.id,
        ),
      ),
    onError,
  );
}

/**
 * Comentários que chegaram depois de `afterCreatedAt` (hora do servidor da
 * abertura), ao vivo: com páginas ainda não carregadas no meio, entram no fim
 * da lista carregada (BR-SOC-013). Até 50 (limite da regra).
 */
export function subscribeCommentArrivals(
  post: CommentedPost,
  afterCreatedAt: number,
  onData: (comments: Comment[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(
      commentsRef(post),
      orderByChild('createdAt'),
      startAt(afterCreatedAt + 1),
      limitToFirst(COMMENT_ARRIVALS_LIMIT),
    ),
    snapshot => onData(parseList(snapshot, CommentSchema)),
    onError,
  );
}

/** W42 numa operação. Passar de 15 s rejeita com `TimeoutError`. */
export function sendComment({
  authorUid,
  authorName,
  post,
  text,
}: {
  authorUid: string;
  authorName: string;
  post: CommentedPost;
  text: string;
}): Promise<void> {
  const commentId = push(commentsRef(post)).key;
  if (commentId === null) {
    return Promise.reject(new Error('Chave do comentário não gerada.'));
  }
  return withTimeout(
    update(
      ref(db),
      buildCommentWrite({
        authorUid,
        authorName,
        post,
        commentId,
        text,
        timestamp: serverTimestamp(),
        countIncrement: increment(1),
      }),
    ),
    COMMENT_WRITE_TIMEOUT_MS,
  );
}

/** W43 (autor do comentário ou dono da postagem). Passar de 15 s rejeita. */
export function deleteComment({
  myUid,
  post,
  comment,
}: {
  myUid: string;
  post: CommentedPost;
  comment: Pick<Comment, 'id' | 'authorUid'>;
}): Promise<void> {
  return withTimeout(
    update(
      ref(db),
      buildCommentDeletion({
        myUid,
        post,
        comment,
        countDecrement: increment(-1),
      }),
    ),
    COMMENT_WRITE_TIMEOUT_MS,
  );
}

/** Comentário já apagado: só a minha entrada solta em `socialOut` sai. */
export function removeMyCommentEntry(uid: string, commentId: string): Promise<void> {
  return withTimeout(
    update(ref(db), buildMyCommentEntryRemoval(uid, commentId)),
    COMMENT_WRITE_TIMEOUT_MS,
  );
}

/** Horário do servidor do meu último comentário (`socialRate/me/comment/at`), ou `null`. */
export async function readMyLastCommentAt(uid: string): Promise<number | null> {
  const snapshot = await readWithTimeout(`socialRate/${uid}/comment/at`);
  const value: unknown = snapshot.val();
  return typeof value === 'number' ? value : null;
}

/** Um comentário por id (autor dele ou quem vê a postagem); ausente = `null`. */
export async function readComment(
  post: CommentedPost,
  commentId: string,
): Promise<Comment | null> {
  const snapshot = await readWithTimeout(
    `comments/${post.authorUid}/${post.id}/${commentId}`,
  );
  const parsed = CommentSchema.safeParse(snapshot.val());
  return parsed.success ? { ...parsed.data, id: commentId } : null;
}

/** `socialOut/me/comments` lido no servidor (passo 2 do W30 e W31). */
export async function readMyComments(uid: string): Promise<MyCommentRef[]> {
  const snapshot = await readWithTimeout(`socialOut/${uid}/comments`);
  return parseMyComments(snapshot.val());
}
