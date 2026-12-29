// Curtidas (STEP-SOC-05, FR-SOC-010, BR-SOC-007, write-sets W40, W41 e A38):
// regras puras das gravações, dos textos e da lista de quem curtiu.

/** Uma curtida como está em `likes/{autor}/{postId}/{uid}`, com o uid da chave. */
export type Like = { uid: string; authorName: string; createdAt: number };

/** Entrada de `socialOut/{uid}/likes/{postId}`: a postagem que curti. */
export type MyLikeRef = { postId: string; postAuthorUid: string };

/** Prazo da gravação (§9 dos requisitos sociais). */
export const LIKE_WRITE_TIMEOUT_MS = 15000;

export const LIKE_LABEL = 'Curtir';
export const LIKES_TITLE = 'Curtidas';
export const NO_LIKES_TEXT = 'Ninguém curtiu ainda.';
export const LIKES_ERROR_TITLE = 'Não foi possível carregar as curtidas';
export const CONTENT_GONE_MESSAGE = 'Este conteúdo não existe mais.';
export const LIKE_FAILED_MESSAGE = 'Não foi possível curtir. Tente de novo.';
export const UNLIKE_FAILED_MESSAGE = 'Não foi possível descurtir. Tente de novo.';

/** Mensagem da falha conforme o que se tentava gravar (§9: "Não foi possível {ação}"). */
export const likeFailedMessage = (wasLiking: boolean): string =>
  wasLiking ? LIKE_FAILED_MESSAGE : UNLIKE_FAILED_MESSAGE;

/** "12 curtidas" / "1 curtida"; `null` com 0 (a linha some, design social SOC-05). */
export function likeCountText(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count === 1 ? '1 curtida' : `${count} curtidas`;
}

/** Rótulo do botão da contagem: "12 curtidas, ver quem curtiu" (design social §10). */
export const likeCountAccessibilityLabel = (count: number): string =>
  `${likeCountText(count) ?? '0 curtidas'}, ver quem curtiu`;

/**
 * W40 (curtir): a curtida, o contador (+1) e a entrada em `socialOut`, numa
 * operação. `countIncrement` é o `increment(1)` do SDK (a função continua pura).
 */
export function buildLikeWrite({
  likerUid,
  likerName,
  postAuthorUid,
  postId,
  timestamp,
  countIncrement,
}: {
  likerUid: string;
  likerName: string;
  postAuthorUid: string;
  postId: string;
  timestamp: object;
  countIncrement: object;
}): Record<string, unknown> {
  return {
    [`likes/${postAuthorUid}/${postId}/${likerUid}`]: {
      authorName: likerName,
      createdAt: timestamp,
    },
    [`posts/${postAuthorUid}/${postId}/likeCount`]: countIncrement,
    [`socialOut/${likerUid}/likes/${postId}`]: { postAuthorUid },
  };
}

/** W41 (descurtir): a curtida sai, o contador desce 1 e a entrada sai. */
export function buildUnlikeWrite({
  likerUid,
  postAuthorUid,
  postId,
  countDecrement,
}: {
  likerUid: string;
  postAuthorUid: string;
  postId: string;
  countDecrement: object;
}): Record<string, unknown> {
  return {
    [`likes/${postAuthorUid}/${postId}/${likerUid}`]: null,
    [`posts/${postAuthorUid}/${postId}/likeCount`]: countDecrement,
    [`socialOut/${likerUid}/likes/${postId}`]: null,
  };
}

/**
 * Lista de quem curtiu (FR-SOC-010): sem quem eu bloqueei e sem contas
 * excluídas (BR-SOC-012; o número continua contando, S-SOC-8), mais recente
 * primeiro.
 */
export const visibleLikes = (
  likes: readonly Like[],
  hiddenUids: ReadonlySet<string>,
): Like[] =>
  likes
    .filter(like => !hiddenUids.has(like.uid))
    .sort((firstLike, secondLike) => secondLike.createdAt - firstLike.createdAt);

/**
 * O que o cartão mostra: sem toque em andamento, o número lido e o "eu
 * curti?" da escuta; durante e depois de toques, o número visto no primeiro
 * toque mais a diferença entre o estado desejado e o daquele momento.
 */
export type LikeOverride = {
  /** Estado desejado (último toque) ou, depois de uma falha, o confirmado. */
  isLiked: boolean;
  /** Número e estado mostrados no primeiro toque. */
  baseCount: number;
  baseIsLiked: boolean;
  /** `likeCount` da postagem no primeiro toque: mudou = dado novo chegou. */
  postLikeCount: number;
};

export function displayedLike({
  postLikeCount,
  isLikedByListener,
  override,
}: {
  postLikeCount: number;
  isLikedByListener: boolean;
  override?: LikeOverride;
}): { isLiked: boolean; count: number } {
  if (override === undefined) {
    return { isLiked: isLikedByListener, count: postLikeCount };
  }
  const difference = Number(override.isLiked) - Number(override.baseIsLiked);
  return {
    isLiked: override.isLiked,
    count: Math.max(0, override.baseCount + difference),
  };
}

/**
 * Sem gravação em andamento, a postagem ao vivo (perfil) com outro número já
 * traz o resultado: a tela volta a usar o dado lido.
 */
export const isOverrideOutdated = (
  override: LikeOverride,
  postLikeCount: number,
): boolean => postLikeCount !== override.postLikeCount;
