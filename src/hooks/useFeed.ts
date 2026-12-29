import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import {
  oldestOf,
  POST_PAGE_SIZE,
  unseenFeedEntries,
  type FeedEntry,
} from '../lib/posts';
import { resolveFeedEntries, type FeedItem } from '../modules/social/feed-flow';
import {
  readFeedPage,
  subscribeFeedArrivals,
} from '../modules/social/posts.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useHiddenAuthorIds } from './useHiddenAuthorIds';

export type FeedView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'ready';
      items: FeedItem[];
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: string | null;
      /** Postagens de contatos que chegaram depois da carga ("Novas postagens"). */
      newPostsCount: number;
    };

type Loaded = {
  items: FeedItem[];
  /** Todas as entradas lidas, mesmo as limpas (cursor e "já vistas"). */
  entries: FeedEntry[];
  hasMore: boolean;
};

const newestCreatedAt = (entries: readonly FeedEntry[]) =>
  entries.reduce((newest, entry) => Math.max(newest, entry.createdAt), 0);

/**
 * Novidades (A34, FR-SOC-008): as 20 mais recentes, as próximas 20 ao chegar
 * no fim e o aviso "Novas postagens" quando um contato publica com a aba
 * aberta (a lista só muda ao tocar). A minha postagem nova entra sozinha no
 * topo. Postagens que sumiram ou ficaram ilegíveis são limpas (W49).
 */
export function useFeed() {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [arrived, setArrived] = useState<FeedEntry[]>([]);
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(new Set());
  // Cada carga da primeira página muda a geração: respostas antigas são ignoradas.
  const generation = useRef(0);

  const authorIds = useMemo(
    () => (loaded?.entries ?? []).map(entry => entry.authorUid),
    [loaded],
  );
  const hiddenAuthorIds = useHiddenAuthorIds(authorIds);
  const hiddenRef = useRef(hiddenAuthorIds);
  hiddenRef.current = hiddenAuthorIds;
  const isConnectedRef = useRef(isConnected);
  isConnectedRef.current = isConnected;

  const resolve = useCallback(
    (entries: readonly FeedEntry[]) =>
      resolveFeedEntries({
        uid,
        entries,
        hiddenAuthorIds: hiddenRef.current,
        isConnected: isConnectedRef.current,
      }),
    [uid],
  );

  const loadFirstPage = useCallback(async () => {
    generation.current += 1;
    const current = generation.current;
    setLoadError(null);
    if (!isConnectedRef.current) {
      setLoaded(null);
      setLoadError(OFFLINE_MESSAGE);
      return;
    }
    try {
      const entries = await readFeedPage(uid);
      const items = await resolve(entries);
      if (current !== generation.current) {
        return;
      }
      setLoaded({ items, entries, hasMore: entries.length === POST_PAGE_SIZE });
      setArrived([]);
      setRemovedIds(new Set());
      setLoadMoreError(null);
    } catch (error) {
      if (current === generation.current) {
        setLoaded(null);
        setLoadError(toUserMessage(error));
      }
    }
  }, [uid, resolve]);

  useEffect(() => {
    loadFirstPage().catch(error => console.error(error));
  }, [loadFirstPage]);

  // Abriu sem conexão: carrega sozinho quando ela volta.
  const isWaitingForConnection = loadError === OFFLINE_MESSAGE;
  useEffect(() => {
    if (isWaitingForConnection && isConnected) {
      loadFirstPage().catch(error => console.error(error));
    }
  }, [isWaitingForConnection, isConnected, loadFirstPage]);

  const loadMore = useCallback(async () => {
    const cursor = loaded === null ? null : oldestOf(loaded.entries);
    if (loaded === null || cursor === null || !loaded.hasMore || isLoadingMore) {
      return;
    }
    const current = generation.current;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const entries = await readFeedPage(uid, cursor);
      const items = await resolve(entries);
      if (current === generation.current) {
        setLoaded(previous =>
          previous === null
            ? previous
            : {
                items: [...previous.items, ...items],
                entries: [...previous.entries, ...entries],
                hasMore: entries.length === POST_PAGE_SIZE,
              },
        );
      }
    } catch (error) {
      setLoadMoreError(toUserMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  }, [loaded, isLoadingMore, uid, resolve]);

  // "Novas postagens": entradas depois da mais nova carregada.
  const baseline = loaded === null ? null : newestCreatedAt(loaded.entries);
  useEffect(() => {
    if (baseline === null) {
      return undefined;
    }
    return subscribeFeedArrivals(uid, baseline, setArrived, error =>
      console.error(error),
    );
  }, [uid, baseline]);

  const shownIds = useMemo(
    () => new Set([...(loaded?.entries ?? []).map(entry => entry.id), ...removedIds]),
    [loaded, removedIds],
  );
  const unseen = useMemo(
    () =>
      unseenFeedEntries(arrived, shownIds).filter(
        entry => !hiddenAuthorIds.has(entry.authorUid),
      ),
    [arrived, shownIds, hiddenAuthorIds],
  );
  // A minha postagem nova não espera o toque: a lista volta ao topo com ela.
  const hasMyNewPost = unseen.some(entry => entry.authorUid === uid);
  useEffect(() => {
    if (hasMyNewPost) {
      loadFirstPage().catch(error => console.error(error));
    }
  }, [hasMyNewPost, loadFirstPage]);

  const removeLocally = useCallback((postId: string) => {
    setRemovedIds(current => new Set([...current, postId]));
  }, []);

  const view = useMemo((): FeedView => {
    if (loadError !== null) {
      return {
        status: 'error',
        message: loadError,
        retry: () => {
          loadFirstPage().catch(error => console.error(error));
        },
      };
    }
    if (loaded === null) {
      return { status: 'loading' };
    }
    return {
      status: 'ready',
      items: loaded.items.filter(
        item =>
          !removedIds.has(item.post.id) &&
          !hiddenAuthorIds.has(item.post.authorUid),
      ),
      hasMore: loaded.hasMore,
      isLoadingMore,
      loadMoreError,
      newPostsCount: unseen.length,
    };
  }, [loadError, loaded, removedIds, hiddenAuthorIds, isLoadingMore, loadMoreError, unseen, loadFirstPage]);

  return {
    view,
    loadMore,
    showNewPosts: loadFirstPage,
    removeLocally,
  };
}
