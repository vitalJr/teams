import type { Post } from './posts';

/** Contadores da página quando a lista viu uma versão do registro. */
export type SeenPageCounters = { version: number; likeCount: number; commentCount: number };

/**
 * O cartão usa os contadores conhecidos (da Postagem aberta) quando são mais
 * novos que a página: mudaram depois da montagem da lista e a página não foi
 * lida de novo desde então (senão ela já é o dado mais novo).
 */
export function withKnownCounters(
  post: Post,
  known: { likeCount: number; commentCount: number; version: number } | undefined,
  listMountVersion: number,
  seenPages: Map<string, SeenPageCounters>,
): Post {
  if (known === undefined || known.version <= listMountVersion) {
    return post;
  }
  const key = `${post.authorUid}/${post.id}`;
  let seen = seenPages.get(key);
  if (seen === undefined || seen.version !== known.version) {
    seen = { version: known.version, likeCount: post.likeCount, commentCount: post.commentCount };
    seenPages.set(key, seen);
  }
  const isPageReread =
    post.likeCount !== seen.likeCount || post.commentCount !== seen.commentCount;
  if (isPageReread) {
    return post;
  }
  return { ...post, likeCount: known.likeCount, commentCount: known.commentCount };
}
