import { useCallback, useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '../lib/errors';
import { PHOTO_PAGE_SIZE, type AlbumPhoto } from '../lib/photos';
import { mergePages, oldestOf } from '../lib/posts';
import {
  rememberPostPreviews,
  subscribeForgottenPosts,
} from '../modules/social/post-images';
import {
  readOlderPhotos,
  subscribeLatestPhotos,
} from '../modules/social/posts.service';
import { useGuardedSubscription } from './useGuardedSubscription';

export type PhotoAlbumView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'denied' }
  | {
      status: 'ready';
      photos: AlbumPhoto[];
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: string | null;
    };

const EMPTY_IDS: ReadonlySet<string> = new Set();
const NO_PHOTOS: AlbumPhoto[] = [];

/**
 * Fotos de `ownerUid` (A41, FR-SOC-013, BR-SOC-009): as 12 mais recentes ao
 * vivo e as anteriores em páginas de 12, mais nova primeiro. O cartão do
 * perfil e a tela usam a mesma consulta (o RTDB a escuta uma vez só).
 */
export function usePhotoAlbum(ownerUid: string) {
  const live = useGuardedSubscription(
    useCallback(
      (onData: (photos: AlbumPhoto[]) => void, onError: (error: Error) => void) =>
        subscribeLatestPhotos(ownerUid, onData, onError),
      [ownerUid],
    ),
  );
  const [olderPages, setOlderPages] = useState<AlbumPhoto[]>(NO_PHOTOS);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(EMPTY_IDS);

  const livePage = useMemo(
    () =>
      live.status === 'ready' && live.data.access === 'allowed'
        ? live.data.value
        : NO_PHOTOS,
    [live],
  );
  const hasMore = livePage.length >= PHOTO_PAGE_SIZE && hasMoreOlder;

  useEffect(() => rememberPostPreviews(livePage), [livePage]);

  // As páginas antigas não são ao vivo: a postagem apagada sai daqui na hora.
  useEffect(
    () =>
      subscribeForgottenPosts((authorUid, postId) => {
        if (authorUid === ownerUid) {
          setRemovedIds(current => new Set([...current, postId]));
        }
      }),
    [ownerUid],
  );

  const loadMore = useCallback(async () => {
    const cursor = oldestOf([...livePage, ...olderPages]);
    if (cursor === null || isLoadingMore || !hasMore) {
      return;
    }
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await readOlderPhotos(ownerUid, cursor);
      rememberPostPreviews(page);
      setOlderPages(current => [...current, ...page]);
      setHasMoreOlder(page.length === PHOTO_PAGE_SIZE);
    } catch (error) {
      setLoadMoreError(toUserMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  }, [livePage, olderPages, ownerUid, isLoadingMore, hasMore]);

  const view = useMemo((): PhotoAlbumView => {
    if (live.status === 'loading') {
      return { status: 'loading' };
    }
    if (live.status === 'error') {
      return { status: 'error', message: live.message, retry: live.retry };
    }
    if (live.data.access === 'denied') {
      return { status: 'denied' };
    }
    return {
      status: 'ready',
      photos: mergePages({
        pages: [olderPages, livePage],
        removedIds,
        hiddenAuthorIds: EMPTY_IDS,
      }),
      hasMore,
      isLoadingMore,
      loadMoreError,
    };
  }, [live, livePage, olderPages, removedIds, hasMore, isLoadingMore, loadMoreError]);

  return { view, loadMore };
}
