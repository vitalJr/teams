// Comentar e apagar comentário (FR-SOC-011, FR-SOC-012, BR-SOC-008, W42 e
// W43): conferências antes de gravar e a tradução das recusas nos textos do
// design social (§4 e SOC-06).

import {
  COMMENT_COOLDOWN_MESSAGE,
  COMMENT_DELETE_FAILED_MESSAGE,
  COMMENT_SEND_FAILED_MESSAGE,
  COMMENT_SEND_TIMEOUT_MESSAGE,
  isWithinCommentInterval,
  type Comment,
  type CommentedPost,
} from '../../lib/comments';
import { isPermissionDenied, OFFLINE_MESSAGE, toUserMessage } from '../../lib/errors';
import { POST_GONE_MESSAGE } from '../../lib/posts';
import { TimeoutError } from '../../lib/timeout';
import { getMyProfile, retryIfMyNameWasStale } from '../auth/auth.service';
import {
  deleteComment,
  readComment,
  readMyLastCommentAt,
  removeMyCommentEntry,
  sendComment,
} from './comments.service';
import { readPost } from './posts.service';

export type CommentActionResult =
  | { status: 'done' }
  | { status: 'failed'; message: string };

const DONE: CommentActionResult = { status: 'done' };

const failed = (message: string): CommentActionResult => ({
  status: 'failed',
  message,
});

// Último envio desta sessão (horário do servidor estimado), por autor: o
// intervalo é avisado sem ida ao banco (como nos recados).
const lastSentAtByAuthor = new Map<string, number>();

/** Só para os testes: esquece os envios da sessão. */
export function forgetCommentSendsForTests(): void {
  lastSentAtByAuthor.clear();
}

/**
 * A regra negou o comentário: postagem apagada, intervalo (marca
 * `socialRate` recente) ou `null` (talvez o nome do cache esteja velho).
 */
async function deniedMessage(
  authorUid: string,
  post: CommentedPost,
  serverNow: () => number,
): Promise<string | null> {
  try {
    if ((await readPost(post.authorUid, post.id)) === 'missing') {
      return POST_GONE_MESSAGE;
    }
    const lastSentAt = await readMyLastCommentAt(authorUid);
    return isWithinCommentInterval(lastSentAt, serverNow())
      ? COMMENT_COOLDOWN_MESSAGE
      : null;
  } catch {
    return COMMENT_SEND_FAILED_MESSAGE;
  }
}

function sendFailureMessage(error: unknown): string {
  if (error instanceof TimeoutError) {
    return COMMENT_SEND_TIMEOUT_MESSAGE;
  }
  if (isPermissionDenied(error)) {
    return COMMENT_SEND_FAILED_MESSAGE;
  }
  return toUserMessage(error);
}

/**
 * W42. Sem conexão ou dentro dos 5 s desta sessão, não grava nada. Numa
 * negação, a postagem apagada vira "Esta postagem não existe mais.", a marca
 * recente vira o aviso de intervalo; senão tenta de novo uma vez se o meu
 * nome do cache estava velho (a regra compara `authorName` com `users/me/name`).
 */
export async function sendCommentWithChecks({
  isConnected,
  serverNow,
  authorUid,
  post,
  text,
}: {
  isConnected: boolean;
  serverNow: () => number;
  authorUid: string;
  post: CommentedPost;
  text: string;
}): Promise<CommentActionResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  if (
    isWithinCommentInterval(lastSentAtByAuthor.get(authorUid) ?? null, serverNow())
  ) {
    return failed(COMMENT_COOLDOWN_MESSAGE);
  }
  const write = (authorName: string) =>
    sendComment({ authorUid, authorName, post, text });
  try {
    const profile = await getMyProfile();
    try {
      await write(profile.name);
    } catch (error) {
      if (!isPermissionDenied(error)) {
        throw error;
      }
      const message = await deniedMessage(authorUid, post, serverNow);
      if (message !== null) {
        return failed(message);
      }
      await retryIfMyNameWasStale(error, profile, fresh => write(fresh.name));
    }
  } catch (error) {
    return failed(sendFailureMessage(error));
  }
  lastSentAtByAuthor.set(authorUid, serverNow());
  return DONE;
}

/**
 * W43. Negado e o comentário já não existe (o dono e o autor apagaram ao
 * mesmo tempo, §9): sucesso sem erro. O autor tira só a própria entrada (a
 * regra só aceita com o comentário fora, e funciona mesmo sem ser mais
 * contato); o dono confere lendo o comentário.
 */
export async function deleteCommentWithChecks({
  isConnected,
  myUid,
  post,
  comment,
}: {
  isConnected: boolean;
  myUid: string;
  post: CommentedPost;
  comment: Pick<Comment, 'id' | 'authorUid'>;
}): Promise<CommentActionResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  try {
    await deleteComment({ myUid, post, comment });
    return DONE;
  } catch (error) {
    if (!isPermissionDenied(error)) {
      return failed(COMMENT_DELETE_FAILED_MESSAGE);
    }
  }
  try {
    if (comment.authorUid === myUid) {
      await removeMyCommentEntry(myUid, comment.id);
      return DONE;
    }
    return (await readComment(post, comment.id)) === null
      ? DONE
      : failed(COMMENT_DELETE_FAILED_MESSAGE);
  } catch {
    return failed(COMMENT_DELETE_FAILED_MESSAGE);
  }
}
