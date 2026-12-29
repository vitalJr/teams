// Montagem de uma página das Novidades (A34) e a limpeza tardia (W49,
// BR-SOC-006, BR-SOC-014): cada entrada vira a postagem lida por id.

import { isStaleFeedEntry, type FeedEntry, type Post } from '../../lib/posts';
import { forgetPostImages } from './post-images';
import { readPost, removeFeedEntry } from './posts.service';

/** Uma postagem das Novidades, com a entrada que a trouxe. */
export type FeedItem = { entry: FeedEntry; post: Post };

/**
 * Lê as postagens das entradas, na mesma ordem. Postagem apagada, ilegível
 * (ex-contato, bloqueio) ou de autor escondido (bloqueado por mim, conta
 * excluída) fica de fora e a entrada é apagada (W49); sem conexão, só fica de
 * fora. Uma leitura que falha por outro motivo rejeita a página.
 */
export async function resolveFeedEntries({
  uid,
  entries,
  hiddenAuthorIds,
  isConnected,
}: {
  uid: string;
  entries: readonly FeedEntry[];
  hiddenAuthorIds: ReadonlySet<string>;
  isConnected: boolean;
}): Promise<FeedItem[]> {
  const results = await Promise.all(
    entries.map(async entry => {
      const post = hiddenAuthorIds.has(entry.authorUid)
        ? 'denied'
        : await readPost(entry.authorUid, entry.id);
      return { entry, post };
    }),
  );
  const items: FeedItem[] = [];
  results.forEach(({ entry, post }) => {
    if (!isStaleFeedEntry(entry, post, hiddenAuthorIds) && typeof post !== 'string') {
      items.push({ entry, post });
      return;
    }
    if (post === 'missing') {
      forgetPostImages(entry.authorUid, entry.id);
    }
    if (isConnected) {
      removeFeedEntry(uid, entry.id).catch(error => console.error(error));
    }
  });
  return items;
}
