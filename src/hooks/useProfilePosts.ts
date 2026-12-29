import { useCallback, useMemo, useState } from 'react';
import { toUserMessage } from '../lib/errors';
import { mergePages, oldestOf, POST_PAGE_SIZE, type Post } from '../lib/posts';
import {
  readOlderPosts,
  subscribeLatestPosts,
} from '../modules/social/posts.service';
import { useGuardedSubscription } from './useGuardedSubscription';

export type ProfilePostsView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'denied' }
  | {
      status: 'ready';
      posts: Post[];
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: string | null;
    };

const EMPTY_IDS: ReadonlySet<string> = new Set();

/**
 * Postagens do perfil de `authorUid` (A35, FR-SOC-007): a primeira página ao
 * vivo (a minha nova aparece no topo e a apagada some) e as anteriores por
 * páginas de 20, ao chegar no fim da lista.
 */
export function useProfilePosts(authorUid: string, isEnabled = true) {
  const live = useGuardedSubscription(
    useCallback(
      (onData: (posts: Post[]) => void, onError: (error: Error) => void) =>
        subscribeLatestPosts(authorUid, POST_PAGE_SIZE, onData, onError),
      [authorUid],
    ),
    isEnabled,
  );
  const [olderPages, setOlderPages] = useState<Post[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(EMPTY_IDS);

  const livePage = useMemo(
    () =>
      live.status === 'ready' && live.data.access === 'allowed'
        ? live.data.value
        : [],
    [live],
  );
  const hasMore = livePage.length >= POST_PAGE_SIZE && hasMoreOlder;

  const loadMore = useCallback(async () => {
    const cursor = oldestOf([...livePage, ...olderPages]);
    if (cursor === null || isLoadingMore || !hasMore) {
      return;
    }
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await readOlderPosts(authorUid, cursor);
      setOlderPages(current => [...current, ...page]);
      setHasMoreOlder(page.length === POST_PAGE_SIZE);
    } catch (error) {
      setLoadMoreError(toUserMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  }, [livePage, olderPages, authorUid, isLoadingMore, hasMore]);

  // As páginas antigas não são ao vivo: a postagem apagada sai daqui na hora.
  const removeLocally = useCallback((postId: string) => {
    setRemovedIds(current => new Set([...current, postId]));
  }, []);

  const view = useMemo((): ProfilePostsView => {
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
      posts: mergePages({
        pages: [olderPages, livePage],
        removedIds,
        hiddenAuthorIds: EMPTY_IDS,
      }),
      hasMore,
      isLoadingMore,
      loadMoreError,
    };
  }, [live, livePage, olderPages, removedIds, hasMore, isLoadingMore, loadMoreError]);

  return { view, loadMore, removeLocally };
}
