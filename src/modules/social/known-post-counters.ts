/**
 * Últimos contadores conhecidos de cada postagem (curtidas e comentários),
 * vindos da escuta da Postagem aberta. As listas (Novidades, Postagens do
 * perfil) usam valores de página, sem escuta por item (write-sets A38): com
 * este registro em memória, o que eu fiz na Postagem já aparece no cartão ao
 * voltar. A escuta já traz a gravação local na hora e a desfaz se falhar.
 */
export type KnownPostCounters = {
  likeCount: number;
  commentCount: number;
  /** Cresce a cada mudança: a lista sabe o que é mais novo que ela. */
  version: number;
};

type CountedPost = {
  authorUid: string;
  id: string;
  likeCount: number;
  commentCount: number;
};

const knownCounters = new Map<string, KnownPostCounters>();
const listeners = new Set<() => void>();
let lastVersion = 0;

const keyOf = (viewerUid: string, authorUid: string, postId: string) =>
  `${viewerUid}|${authorUid}|${postId}`;

export function rememberPostCounters(viewerUid: string, post: CountedPost): void {
  const key = keyOf(viewerUid, post.authorUid, post.id);
  const current = knownCounters.get(key);
  if (
    current !== undefined &&
    current.likeCount === post.likeCount &&
    current.commentCount === post.commentCount
  ) {
    return;
  }
  lastVersion += 1;
  knownCounters.set(key, {
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    version: lastVersion,
  });
  listeners.forEach(listener => listener());
}

export const knownPostCounters = (
  viewerUid: string,
  authorUid: string,
  postId: string,
): KnownPostCounters | undefined => knownCounters.get(keyOf(viewerUid, authorUid, postId));

/** Versão atual: a lista guarda a da montagem e ignora o que é mais velho. */
export const knownCountersVersion = (): number => lastVersion;

export function subscribeKnownPostCounters(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function forgetKnownPostCountersForTests(): void {
  knownCounters.clear();
  listeners.clear();
  lastVersion = 0;
}
