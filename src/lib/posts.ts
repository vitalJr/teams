// Postagens e Novidades (STEP-SOC-04, FR-SOC-007, 008, 009, BR-SOC-005, 006,
// write-sets W38, W39 e W49): regras puras das gravações, das listas e dos textos.

import { pendingCountAccessibilityText } from './testimonials';

/** Tamanho da foto guardado na postagem, para reservar o espaço na lista. */
export type PostPhotoSize = { width: number; height: number };

/** Uma postagem como está em `posts/{autor}/{id}`, com o autor da chave. */
export type Post = {
  id: string;
  authorUid: string;
  text?: string;
  photo?: PostPhotoSize;
  createdAt: number;
  likeCount: number;
  commentCount: number;
  /** Id e hora do servidor do último comentário (SOC-06, aviso do dono A40). */
  lastCommentId?: string;
  lastCommentAt?: number;
};

/** Entrada das Novidades (`feed/{leitor}/{id}`), com o id da postagem. */
export type FeedEntry = { id: string; authorUid: string; createdAt: number };

/** Foto pronta para publicar: completa e prévia, as duas em data URL JPEG. */
export type PreparedPostPhoto = PostPhotoSize & {
  fullImage: string;
  preview: string;
};

/** Limite do texto (BR-SOC-005, UTF-16 como na L-DLV-4). */
export const POST_MAX_LENGTH = 1000;
/** Intervalo mínimo entre duas postagens da mesma pessoa (BR-SOC-005). */
export const POST_INTERVAL_MS = 30000;
/** Postagens com foto existentes por pessoa (BR-SOC-005). */
export const POST_PHOTO_LIMIT = 50;
/** Página das Novidades e das postagens do perfil (S-SOC-12). */
export const POST_PAGE_SIZE = 20;
/** Prazo da publicação e da exclusão (§9 dos requisitos sociais). */
export const POST_WRITE_TIMEOUT_MS = 15000;
/** Prévia das listas: até 480 px no lado maior (S-SOC-5). */
export const PREVIEW_MAX_SIDE = 480;
/** Prévia: até 40 KiB = 54.639 caracteres com o prefixo (rules-design §30). */
export const PREVIEW_MAX_LENGTH = 54639;
/** O contador aparece a partir de 90% do limite (design social §4). */
export const POST_COUNTER_FROM = 0.9;

export const FEED_TITLE = 'Novidades';
export const NEW_POST_TITLE = 'Nova postagem';
export const MY_PROFILE_LABEL = 'Meu perfil';
export const PUBLISH_LABEL = 'Publicar';
export const PUBLISHING_LABEL = 'Publicando…';
export const POST_PLACEHOLDER = 'No que você está pensando?';
export const POST_AUDIENCE_TEXT = 'Seus contatos veem esta postagem.';
export const FEED_PROMPT_TEXT = 'O que há de novo?';
export const REMOVE_PHOTO_LABEL = 'Remover foto';
export const NEW_POSTS_LABEL = 'Novas postagens';
export const POSTS_SECTION_TITLE = 'Postagens';
export const NO_POSTS_TEXT = 'Nenhuma postagem ainda.';
export const FEED_EMPTY_TITLE = 'Nada por aqui ainda';
export const FEED_EMPTY_TEXT =
  'As postagens suas e dos seus contatos aparecem aqui.';
export const FEED_ERROR_TITLE = 'Não foi possível carregar as novidades';
export const FEED_ERROR_TEXT = 'Tente de novo em alguns instantes.';
/** Junto do erro das Novidades: as conversas continuam no cabeçalho (S-SOC-18). */
export const FEED_ERROR_CONVERSATIONS_HINT =
  'Suas conversas continuam no ícone acima.';
export const DELETE_POST_LABEL = 'Apagar postagem';
export const DELETE_POST_TITLE = 'Apagar postagem?';
export const DELETE_POST_MESSAGE =
  'A postagem, a foto, as curtidas e os comentários somem para todos. Não é possível desfazer.';
export const POST_DELETED_MESSAGE = 'Postagem apagada.';
export const POST_DELETE_FAILED_MESSAGE =
  'Não foi possível apagar a postagem. Tente de novo.';
export const POST_GONE_MESSAGE = 'Esta postagem não existe mais.';
export const DISCARD_POST_TITLE = 'Descartar postagem?';
export const DISCARD_POST_MESSAGE = 'O texto e a foto não serão publicados.';
export const KEEP_EDITING_LABEL = 'Continuar editando';
export const DISCARD_LABEL = 'Descartar';
export const PHOTO_LIMIT_MESSAGE =
  'Você chegou ao limite de 50 fotos. Apague uma postagem com foto para publicar outra.';
export const POST_COOLDOWN_MESSAGE =
  'Aguarde alguns segundos para publicar de novo.';
export const POST_PUBLISH_FAILED_MESSAGE =
  'Não foi possível publicar. Tente de novo.';
export const PHOTO_RETRY_TEXT = 'Tocar para tentar de novo';

/** Texto que vai para o banco: sem espaços nas pontas (a regra recusa). */
export const normalizedPostText = (text: string): string => text.trim();

/** "Publicar" fica ativo com texto (sem contar espaços) ou com foto (FR-SOC-007). */
export const canPublishPost = (text: string, hasPhoto: boolean): boolean =>
  hasPhoto || normalizedPostText(text) !== '';

/** Contador do campo a partir de 90% do limite, ou `null` (design social §4). */
export function postCounterText(text: string): string | null {
  return text.length >= POST_MAX_LENGTH * POST_COUNTER_FROM
    ? `${text.length}/${POST_MAX_LENGTH}`
    : null;
}

/** Ainda dentro dos 30 s desde a última postagem (relógio do servidor). */
export const isWithinPostInterval = (
  lastPostedAt: number | null,
  serverNow: number,
): boolean =>
  lastPostedAt !== null && serverNow - lastPostedAt < POST_INTERVAL_MS;

/** Já tem 50 postagens com foto: só pode publicar texto (FR-SOC-007). */
export const hasReachedPhotoLimit = (photoCount: number): boolean =>
  photoCount >= POST_PHOTO_LIMIT;

/**
 * W38: postagem, marca de intervalo, foto, prévia, contador de fotos e as
 * entradas das Novidades (a minha e a de cada contato), numa operação.
 * `countIncrement` é o `increment(1)` do SDK (a função continua pura).
 */
export function buildPostWrite({
  authorUid,
  postId,
  text,
  photo,
  readerUids,
  timestamp,
  countIncrement,
}: {
  authorUid: string;
  postId: string;
  text: string;
  photo?: PreparedPostPhoto;
  /** Contatos atuais, sem contas excluídas; eu entro sempre. */
  readerUids: readonly string[];
  timestamp: object;
  countIncrement: object;
}): Record<string, unknown> {
  const trimmed = normalizedPostText(text);
  const changes: Record<string, unknown> = {
    [`posts/${authorUid}/${postId}`]: {
      ...(trimmed === '' ? {} : { text: trimmed }),
      ...(photo === undefined
        ? {}
        : { photo: { width: photo.width, height: photo.height } }),
      createdAt: timestamp,
      likeCount: 0,
      commentCount: 0,
    },
    [`socialRate/${authorUid}/post`]: { at: timestamp, id: postId },
  };
  if (photo !== undefined) {
    changes[`postPhotos/${authorUid}/${postId}`] = photo.fullImage;
    changes[`postPreviews/${authorUid}/${postId}`] = {
      image: photo.preview,
      createdAt: timestamp,
    };
    Object.assign(changes, photoCountChange(authorUid, postId, timestamp, countIncrement));
  }
  new Set([authorUid, ...readerUids]).forEach(readerUid => {
    changes[`feed/${readerUid}/${postId}`] = { authorUid, createdAt: timestamp };
  });
  return changes;
}

/**
 * W39: só o autor. Postagem, foto, prévia, contador (−1) e as entradas das
 * Novidades dos contatos atuais; as dos ex-contatos saem pelo W49 de cada um.
 * As curtidas (SOC-05) e os comentários (SOC-06) saem junto (a regra exige
 * os dois nós ausentes). As entradas `socialOut` de quem curtiu ou comentou
 * ficam soltas (inofensivas).
 */
export function buildPostDeletion({
  authorUid,
  post,
  readerUids,
  timestamp,
  countDecrement,
}: {
  authorUid: string;
  post: Pick<Post, 'id' | 'photo'>;
  readerUids: readonly string[];
  timestamp: object;
  countDecrement: object;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`posts/${authorUid}/${post.id}`]: null,
    [`likes/${authorUid}/${post.id}`]: null,
    [`comments/${authorUid}/${post.id}`]: null,
  };
  if (post.photo !== undefined) {
    changes[`postPhotos/${authorUid}/${post.id}`] = null;
    changes[`postPreviews/${authorUid}/${post.id}`] = null;
    Object.assign(changes, photoCountChange(authorUid, post.id, timestamp, countDecrement));
  }
  new Set([authorUid, ...readerUids]).forEach(readerUid => {
    changes[`feed/${readerUid}/${post.id}`] = null;
  });
  return changes;
}

/** O contador muda preso à foto desta postagem (D-SOC-5). */
const photoCountChange = (
  authorUid: string,
  postId: string,
  timestamp: object,
  countChange: object,
): Record<string, unknown> => ({
  [`photoCounts/${authorUid}/count`]: countChange,
  [`photoCounts/${authorUid}/lastPostId`]: postId,
  [`photoCounts/${authorUid}/updatedAt`]: timestamp,
});

/** Quem vê "Apagar postagem": só o autor (FR-SOC-009). */
export const canDeletePost = (
  post: Pick<Post, 'authorUid'>,
  myUid: string,
): boolean => post.authorUid === myUid;

/** Mais novo primeiro; empate pelo id (a mesma ordem da consulta, invertida). */
export function compareNewestFirst(
  first: { id: string; createdAt: number },
  second: { id: string; createdAt: number },
): number {
  if (first.createdAt !== second.createdAt) {
    return second.createdAt - first.createdAt;
  }
  if (first.id === second.id) {
    return 0;
  }
  return first.id < second.id ? 1 : -1;
}

/** Junta páginas sem repetidos, sem os removidos e sem autores escondidos. */
export function mergePages<Item extends { id: string; createdAt: number; authorUid: string }>({
  pages,
  removedIds,
  hiddenAuthorIds,
}: {
  pages: readonly (readonly Item[])[];
  removedIds: ReadonlySet<string>;
  hiddenAuthorIds: ReadonlySet<string>;
}): Item[] {
  const byId = new Map<string, Item>();
  pages.forEach(page => page.forEach(item => byId.set(item.id, item)));
  return [...byId.values()]
    .filter(
      item => !removedIds.has(item.id) && !hiddenAuthorIds.has(item.authorUid),
    )
    .sort(compareNewestFirst);
}

/** O item mais antigo de uma lista (cursor de "carregar mais"), ou `null`. */
export function oldestOf<Item extends { id: string; createdAt: number }>(
  items: readonly Item[],
): Item | null {
  return items.reduce<Item | null>(
    (oldest, item) =>
      oldest === null || compareNewestFirst(item, oldest) > 0 ? item : oldest,
    null,
  );
}

/**
 * Entradas que chegaram depois da carga (aviso "Novas postagens", FR-SOC-008):
 * as que não estão na lista carregada nem foram tiradas dela.
 */
export const unseenFeedEntries = (
  arrived: readonly FeedEntry[],
  shownIds: ReadonlySet<string>,
): FeedEntry[] => arrived.filter(entry => !shownIds.has(entry.id));

/**
 * W49: entrada cuja postagem não existe mais, não pode ser lida (ex-contato,
 * bloqueio) ou cujo autor está escondido (bloqueado por mim, conta excluída).
 */
export const isStaleFeedEntry = (
  entry: FeedEntry,
  post: Post | 'missing' | 'denied',
  hiddenAuthorIds: ReadonlySet<string>,
): boolean =>
  post === 'missing' || post === 'denied' || hiddenAuthorIds.has(entry.authorUid);

/** Altura da foto na largura do cartão, proporção original, até 320 (design social §6). */
export function postPhotoHeight(
  size: PostPhotoSize,
  availableWidth: number,
  maxHeight: number,
): number {
  if (availableWidth <= 0) {
    return Math.min(maxHeight, size.height);
  }
  return Math.min(maxHeight, Math.round((availableWidth * size.height) / size.width));
}

/** Rótulo da foto para o leitor de tela (design social §10). */
export const postPhotoAccessibilityLabel = (authorName: string) =>
  `Foto da postagem de ${authorName}`;

/** Leitura do leitor de tela de uma postagem. */
export function postAccessibilityLabel(
  authorName: string,
  dateText: string,
  post: Pick<Post, 'text' | 'photo'>,
): string {
  const parts = [`Postagem de ${authorName}`, dateText];
  if (post.text !== undefined) {
    parts.push(post.text);
  }
  if (post.photo !== undefined) {
    parts.push('com foto');
  }
  return parts.join(', ');
}

/** Rótulo do avatar "Meu perfil" com o número de depoimentos pendentes. */
export const myProfileButtonLabel = (pendingCount: number): string =>
  pendingCount > 0
    ? `${MY_PROFILE_LABEL}, ${pendingCountAccessibilityText(pendingCount)}`
    : MY_PROFILE_LABEL;

/** Rótulo acessível da aba Novidades: "Novidades, 2 depoimentos pendentes" (S-SOC-9). */
export const feedTabLabel = (title: string, pendingCount: number): string =>
  pendingCount > 0
    ? `${title}, ${pendingCountAccessibilityText(pendingCount)}`
    : title;
