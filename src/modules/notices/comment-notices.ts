import type { Comment } from '../../lib/comments';
import type { Post } from '../../lib/posts';

/** Comentário novo numa postagem minha (BR-SOC-013, FR-SOC-011). */
export type CommentNoticeEvent = {
  kind: 'comment';
  /** Eu (dono da postagem): o toque abre a Postagem. */
  ownerUid: string;
  postId: string;
  commentId: string;
  authorUid: string;
  authorName: string;
  /** Do perfil público, quando o autor é um contato já escutado (D33). */
  authorPhoto?: string;
  text: string;
  /** O autor tem marcador de exclusão conhecido nesta sessão: sem aviso. */
  isAuthorDeleted: boolean;
};

/** O comentário a ler antes do aviso (`lastCommentId` da postagem). */
export type CommentNoticeCandidate = { postId: string; commentId: string };

/**
 * A40: a partir de `posts/me` com o `lastCommentAt` mais recente (ao vivo).
 * A primeira lista vira a base; depois, só a postagem com `lastCommentAt`
 * acima do maior já visto (apagar um comentário ou a postagem não avisa).
 * `undefined` (ainda não chegou ou falhou): a próxima lista vira a base.
 */
export function createCommentNoticeTracker() {
  let newestSeen: number | null = null;

  return {
    next(latest: readonly Post[] | undefined): CommentNoticeCandidate[] {
      if (latest === undefined) {
        newestSeen = null;
        return [];
      }
      const newestInList = latest.reduce(
        (newest, post) => Math.max(newest, post.lastCommentAt ?? 0),
        0,
      );
      if (newestSeen === null) {
        newestSeen = newestInList;
        return [];
      }
      const baseline = newestSeen;
      newestSeen = Math.max(baseline, newestInList);
      return latest.flatMap(post =>
        post.lastCommentId !== undefined && (post.lastCommentAt ?? 0) > baseline
          ? [{ postId: post.id, commentId: post.lastCommentId }]
          : [],
      );
    },
  };
}

/** O aviso pronto, com o comentário lido (`null` = já apagado: sem aviso). */
export function toCommentNotice(
  ownerUid: string,
  candidate: CommentNoticeCandidate,
  comment: Comment | null,
  isDeleted: (uid: string) => boolean,
): CommentNoticeEvent | null {
  if (comment === null) {
    return null;
  }
  return {
    kind: 'comment',
    ownerUid,
    postId: candidate.postId,
    commentId: candidate.commentId,
    authorUid: comment.authorUid,
    authorName: comment.authorName,
    text: comment.text,
    isAuthorDeleted: isDeleted(comment.authorUid),
  };
}
