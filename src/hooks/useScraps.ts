import { useCallback, useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '../lib/errors';
import {
  arrivedScrapIds,
  newestCreatedAt,
  SCRAP_PAGE_SIZE,
  visibleScraps,
  type Scrap,
} from '../lib/scraps';
import {
  readOlderScraps,
  subscribeLatestScraps,
} from '../modules/social/scraps.service';
import { useBlockedUsers } from './useBlockedUsers';
import { useDeletedUsers } from './useDeletedUsers';
import { useGuardedSubscription } from './useGuardedSubscription';

export type ScrapsView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'denied' }
  | {
      status: 'ready';
      scraps: Scrap[];
      /** Chegaram ao vivo depois da primeira carga (tag "Novo", BR-SOC-013). */
      arrivedIds: ReadonlySet<string>;
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: string | null;
    };

const EMPTY_IDS: ReadonlySet<string> = new Set();

/**
 * Recados de `ownerUid` (A32): a primeira página ao vivo, "Ver mais" por
 * páginas de 20 e, escondidos, os de autores bloqueados por mim ou com conta
 * excluída (BR-SOC-012, D-SOC-7).
 */
export function useScraps(ownerUid: string, isEnabled = true) {
  const live = useGuardedSubscription(
    useCallback(
      (onData: (scraps: Scrap[]) => void, onError: (error: Error) => void) =>
        subscribeLatestScraps(ownerUid, SCRAP_PAGE_SIZE, onData, onError),
      [ownerUid],
    ),
    isEnabled,
  );
  const [olderPages, setOlderPages] = useState<Scrap[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(EMPTY_IDS);
  const [newestAtFirstLoad, setNewestAtFirstLoad] = useState<number | null>(
    null,
  );

  const livePage = useMemo(
    () =>
      live.status === 'ready' && live.data.access === 'allowed'
        ? live.data.value
        : [],
    [live],
  );
  const isLiveReady = live.status === 'ready';
  useEffect(() => {
    if (isLiveReady) {
      // Lista vazia na primeira carga: qualquer recado depois dela é novo.
      setNewestAtFirstLoad(
        current => current ?? newestCreatedAt(livePage) ?? 0,
      );
    }
  }, [isLiveReady, livePage]);

  const blockedUsers = useBlockedUsers();
  const authorIds = useMemo(
    () => [...livePage, ...olderPages].map(scrap => scrap.authorUid),
    [livePage, olderPages],
  );
  const deletedAuthors = useDeletedUsers(authorIds);
  const hiddenAuthorIds = useMemo(() => {
    const hidden = new Set(deletedAuthors);
    if (blockedUsers.status === 'ready') {
      blockedUsers.data.forEach(blocked => hidden.add(blocked.id));
    }
    return hidden;
  }, [blockedUsers, deletedAuthors]);

  const loadMore = useCallback(async () => {
    const cursor = [...livePage, ...olderPages].reduce<Scrap | null>(
      (oldest, scrap) =>
        oldest === null || scrap.createdAt < oldest.createdAt ? scrap : oldest,
      null,
    );
    if (cursor === null || isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await readOlderScraps(ownerUid, cursor);
      setOlderPages(current => [...current, ...page]);
      setHasMoreOlder(page.length === SCRAP_PAGE_SIZE);
    } catch (error) {
      setLoadMoreError(toUserMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  }, [livePage, olderPages, ownerUid, isLoadingMore]);

  const removeLocally = useCallback((scrapId: string) => {
    setRemovedIds(current => new Set([...current, scrapId]));
  }, []);

  const view = useMemo((): ScrapsView => {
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
      scraps: visibleScraps({
        livePage,
        olderPages,
        removedIds,
        hiddenAuthorIds,
      }),
      arrivedIds: arrivedScrapIds(livePage, newestAtFirstLoad),
      hasMore: livePage.length >= SCRAP_PAGE_SIZE && hasMoreOlder,
      isLoadingMore,
      loadMoreError,
    };
  }, [
    live,
    livePage,
    olderPages,
    removedIds,
    hiddenAuthorIds,
    hasMoreOlder,
    isLoadingMore,
    loadMoreError,
    newestAtFirstLoad,
  ]);

  return { view, loadMore, removeLocally };
}
