// Comentários (STEP-SOC-06, FR-SOC-011, FR-SOC-012, BR-SOC-008, write-sets
// W42, W43 e A39): regras puras das gravações, da lista e dos textos.

/** Um comentário como está em `comments/{autorDaPostagem}/{postId}/{id}`. */
export type Comment = {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: number;
};

/** Entrada de `socialOut/{uid}/comments/{id}`: onde está um comentário meu. */
export type MyCommentRef = { commentId: string; postAuthorUid: string; postId: string };

/** A postagem de um comentário (W42, W43): o autor dela e o id. */
export type CommentedPost = { authorUid: string; id: string };

/** Limite do texto (BR-SOC-008, UTF-16 como na L-DLV-4). */
export const COMMENT_MAX_LENGTH = 500;
/** Intervalo mínimo entre dois comentários do mesmo autor (BR-SOC-008). */
export const COMMENT_INTERVAL_MS = 5000;
/** Página da lista, mais antigo primeiro (BR-SOC-008). */
export const COMMENT_PAGE_SIZE = 30;
/** Prazo do envio e da exclusão (§9 dos requisitos sociais). */
export const COMMENT_WRITE_TIMEOUT_MS = 15000;
/** O contador aparece a partir de 90% do limite (design social §4). */
export const COMMENT_COUNTER_FROM = Math.ceil(COMMENT_MAX_LENGTH * 0.9);

export const POST_TITLE = 'Postagem';
export const COMMENT_LABEL = 'Comentar';
export const COMMENTS_CARD_TITLE = 'Comentários';
export const NO_COMMENTS_TEXT = 'Nenhum comentário ainda. Seja o primeiro.';
export const SEE_MORE_COMMENTS_LABEL = 'Ver mais comentários';
export const COMMENT_PLACEHOLDER = 'Escreva um comentário…';
export const DELETE_COMMENT_LABEL = 'Apagar comentário';
export const DELETE_COMMENT_TITLE = 'Apagar comentário?';
export const DELETE_COMMENT_MESSAGE = 'Some para todos. Não é possível desfazer.';
export const COMMENT_DELETED_MESSAGE = 'Comentário apagado.';
export const COMMENT_COOLDOWN_MESSAGE =
  'Aguarde alguns segundos para comentar de novo.';
export const COMMENT_SEND_FAILED_MESSAGE = 'Não foi possível comentar.';
export const COMMENT_SEND_TIMEOUT_MESSAGE =
  'Não foi possível comentar. Tente de novo.';
export const COMMENT_DELETE_FAILED_MESSAGE =
  'Não foi possível apagar o comentário. Tente de novo.';
export const POST_GONE_TITLE = 'Esta postagem não existe mais';
export const GO_BACK_LABEL = 'Voltar';

/**
 * W42: o comentário, o contador (+1), o id e a hora do último comentário na
 * postagem, a marca de intervalo e a entrada "o que escrevi", numa operação.
 * `countIncrement` é o `increment(1)` do SDK (a função continua pura).
 */
export function buildCommentWrite({
  authorUid,
  authorName,
  post,
  commentId,
  text,
  timestamp,
  countIncrement,
}: {
  authorUid: string;
  authorName: string;
  post: CommentedPost;
  commentId: string;
  text: string;
  timestamp: object;
  countIncrement: object;
}): Record<string, unknown> {
  const postPath = `posts/${post.authorUid}/${post.id}`;
  return {
    [`comments/${post.authorUid}/${post.id}/${commentId}`]: {
      authorUid,
      authorName,
      text: text.trim(),
      createdAt: timestamp,
    },
    [`${postPath}/commentCount`]: countIncrement,
    [`${postPath}/lastCommentId`]: commentId,
    [`${postPath}/lastCommentAt`]: timestamp,
    [`socialRate/${authorUid}/comment`]: { at: timestamp, id: commentId },
    [`socialOut/${authorUid}/comments/${commentId}`]: {
      postAuthorUid: post.authorUid,
      postId: post.id,
    },
  };
}

/**
 * W43: o comentário sai, o contador desce 1 preso ao id apagado e, só para o
 * autor do comentário, a própria entrada de `socialOut` sai junto.
 */
export function buildCommentDeletion({
  myUid,
  post,
  comment,
  countDecrement,
}: {
  myUid: string;
  post: CommentedPost;
  comment: Pick<Comment, 'id' | 'authorUid'>;
  countDecrement: object;
}): Record<string, unknown> {
  const postPath = `posts/${post.authorUid}/${post.id}`;
  const changes: Record<string, unknown> = {
    [`comments/${post.authorUid}/${post.id}/${comment.id}`]: null,
    [`${postPath}/commentCount`]: countDecrement,
    [`${postPath}/lastRemovedCommentId`]: comment.id,
  };
  if (comment.authorUid === myUid) {
    changes[`socialOut/${myUid}/comments/${comment.id}`] = null;
  }
  return changes;
}

/** Corrida dono × autor (§9): o comentário já saiu; o autor tira só a própria entrada. */
export const buildMyCommentEntryRemoval = (
  myUid: string,
  commentId: string,
): Record<string, unknown> => ({
  [`socialOut/${myUid}/comments/${commentId}`]: null,
});

/** Quem vê "Apagar comentário": o autor dele e o dono da postagem (FR-SOC-012). */
export const canDeleteComment = (
  comment: Pick<Comment, 'authorUid'>,
  postAuthorUid: string,
  myUid: string,
): boolean => myUid === comment.authorUid || myUid === postAuthorUid;

/** "Enviar" fica desativado com o texto vazio ou só com espaços. */
export const canSendComment = (text: string): boolean => text.trim() !== '';

/** Ainda dentro do intervalo de 5 s desde o último comentário (relógio do servidor). */
export const isWithinCommentInterval = (
  lastSentAt: number | null,
  serverNow: number,
): boolean =>
  lastSentAt !== null && serverNow - lastSentAt < COMMENT_INTERVAL_MS;

/** "3 comentários" / "1 comentário"; `null` com 0 (o trecho some). */
export function commentCountText(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count === 1 ? '1 comentário' : `${count} comentários`;
}

/** Rótulo do botão da contagem: "3 comentários, ver comentários". */
export const commentCountAccessibilityLabel = (count: number): string =>
  `${commentCountText(count) ?? '0 comentários'}, ver comentários`;

/** Mais antigo primeiro; empate pelo id (a mesma ordem da consulta). */
export function compareOldestFirst(
  first: Pick<Comment, 'id' | 'createdAt'>,
  second: Pick<Comment, 'id' | 'createdAt'>,
): number {
  if (first.createdAt !== second.createdAt) {
    return first.createdAt - second.createdAt;
  }
  if (first.id === second.id) {
    return 0;
  }
  return first.id < second.id ? -1 : 1;
}

/**
 * Lista exibida: sem quem eu bloqueei e sem contas excluídas (BR-SOC-008 e
 * 012; o número da postagem continua contando), mais antigo primeiro.
 */
export const visibleComments = (
  comments: readonly Comment[],
  hiddenAuthorIds: ReadonlySet<string>,
): Comment[] =>
  comments
    .filter(comment => !hiddenAuthorIds.has(comment.authorUid))
    .sort(compareOldestFirst);

/**
 * Comentários que chegaram com a tela aberta (tag "Novo", BR-SOC-013): de
 * outra pessoa e com hora do servidor depois da abertura.
 */
export function arrivedCommentIds(
  comments: readonly Comment[],
  openedAt: number | null,
  myUid: string,
): Set<string> {
  if (openedAt === null) {
    return new Set();
  }
  return new Set(
    comments
      .filter(comment => comment.authorUid !== myUid && comment.createdAt > openedAt)
      .map(comment => comment.id),
  );
}

/** Leitura do leitor de tela de um comentário (design social §10). */
export const commentAccessibilityLabel = (
  authorName: string,
  dateText: string,
  text: string,
) => `Comentário de ${authorName}, ${dateText}: ${text}`;

/** Pílula acima do composer (design social §4). */
export const newCommentsPillText = (count: number) =>
  count === 1 ? '1 novo comentário' : `${count} novos comentários`;

/** Anúncio único e educado do leitor de tela (design social §4, item 7). */
export const newCommentAnnouncement = (authorName: string) =>
  `Novo comentário de ${authorName}`;

/** Título do aviso ao dono da postagem (design social §4). */
export const commentNoticeTitle = (authorName: string) =>
  `${authorName} comentou sua postagem`;
