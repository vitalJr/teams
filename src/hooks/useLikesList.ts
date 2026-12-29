import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toUserMessage } from '../lib/errors';
import { visibleLikes, type Like } from '../lib/likes';
import { readPostLikes } from '../modules/social/likes.service';
import { useHiddenAuthorIds } from './useHiddenAuthorIds';

export type LikesListView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; likes: Like[] };

/**
 * Quem curtiu (A38, FR-SOC-010): a lista inteira lida ao abrir, sem quem eu
 * bloqueei e sem contas excluídas (o número da postagem continua contando).
 */
export function useLikesList(authorUid: string, postId: string): LikesListView {
  const [likes, setLikes] = useState<Like[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Cada carga muda a geração: a resposta de uma carga antiga é ignorada.
  const generation = useRef(0);

  const load = useCallback(async () => {
    generation.current += 1;
    const current = generation.current;
    setLoadError(null);
    setLikes(null);
    try {
      const loaded = await readPostLikes(authorUid, postId);
      if (current === generation.current) {
        setLikes(loaded);
      }
    } catch (error) {
      if (current === generation.current) {
        setLoadError(toUserMessage(error));
      }
    }
  }, [authorUid, postId]);

  useEffect(() => {
    load().catch(error => console.error(error));
  }, [load]);

  const hiddenUids = useHiddenAuthorIds(
    useMemo(() => (likes ?? []).map(like => like.uid), [likes]),
  );

  return useMemo((): LikesListView => {
    if (loadError !== null) {
      return {
        status: 'error',
        message: loadError,
        retry: () => {
          load().catch(error => console.error(error));
        },
      };
    }
    if (likes === null) {
      return { status: 'loading' };
    }
    return { status: 'ready', likes: visibleLikes(likes, hiddenUids) };
  }, [loadError, likes, hiddenUids, load]);
}
