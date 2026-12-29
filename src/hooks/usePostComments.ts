import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  arrivedCommentIds,
  visibleComments,
  type Comment,
  type CommentedPost,
} from '../lib/comments';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import { reportListenerDenied } from '../lib/listener-denials';
import {
  createCommentPages,
  type CommentPages,
  type CommentPagesSnapshot,
} from '../modules/social/comment-pages';
import {
  subscribeCommentArrivals,
  subscribeCommentPage,
} from '../modules/social/comments.service';
import { useCurrentUser } from './useAuth';
import { useIsOffline, useServerNow } from './useConnection';
import { useHiddenAuthorIds } from './useHiddenAuthorIds';
import { useSubscription, type Subscribe } from './useSubscription';

export type PostCommentsView =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'denied' }
  | {
      status: 'ready';
      comments: Comment[];
      /** Chegaram com a tela aberta (tag "Novo", BR-SOC-013). */
      arrivedIds: ReadonlySet<string>;
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: string | null;
      loadMore: () => void;
    };

const NO_COMMENTS: Comment[] = [];
const NOT_SUBSCRIBED = () => undefined;

/** Carregados + chegados (sem repetidos), mais antigo primeiro. */
const mergeById = (loaded: readonly Comment[], arrived: readonly Comment[]) => [
  ...new Map([...loaded, ...arrived].map(comment => [comment.id, comment])).values(),
];

/**
 * Comentários de uma postagem (A39): páginas de 30 ao vivo, mais antigo
 * primeiro, os que chegam com a tela aberta no fim da lista carregada, e escondidos os de quem eu bloqueei ou com conta excluída
 * (BR-SOC-008, 012). Sem conexão na primeira carga: erro com "Tentar de novo".
 */
export function usePostComments(post: CommentedPost): PostCommentsView {
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const serverNow = useServerNow();
  const [snapshot, setSnapshot] = useState<CommentPagesSnapshot>({ status: 'loading' });
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const pagesRef = useRef<CommentPages | null>(null);
  const { authorUid, id: postId } = post;

  useEffect(() => {
    const pages = createCommentPages({
      subscribePage: (cursor, onData, onError) =>
        subscribeCommentPage({ authorUid, id: postId }, cursor, onData, onError),
      onChange: setSnapshot,
    });
    pagesRef.current = pages;
    pages.start();
    return () => pages.stop();
  }, [authorUid, postId]);

  const isReady = snapshot.status === 'ready';
  useEffect(() => {
    if (isReady) {
      // Hora do servidor da primeira carga: o que vier depois é "Novo".
      setOpenedAt(current => current ?? serverNow());
    }
  }, [isReady, serverNow]);

  useEffect(() => {
    if (snapshot.status === 'denied') {
      reportListenerDenied();
    }
  }, [snapshot.status]);

  // Com páginas não carregadas no meio, os que chegam entram no fim mesmo assim.
  const hasMore = snapshot.status === 'ready' && snapshot.hasMore;
  const arrivals = useSubscription(
    useCallback<Subscribe<Comment[]>>(
      (onData, onError) =>
        hasMore && openedAt !== null
          ? subscribeCommentArrivals({ authorUid, id: postId }, openedAt, onData, onError)
          : NOT_SUBSCRIBED,
      [hasMore, openedAt, authorUid, postId],
    ),
  );
  const arrivedComments =
    hasMore && arrivals.status === 'ready' ? arrivals.data : NO_COMMENTS;

  const comments = useMemo(
    () =>
      snapshot.status === 'ready'
        ? mergeById(snapshot.comments, arrivedComments)
        : NO_COMMENTS,
    [snapshot, arrivedComments],
  );
  const authorIds = useMemo(() => comments.map(comment => comment.authorUid), [comments]);
  const hiddenAuthorIds = useHiddenAuthorIds(authorIds);
  const retry = useCallback(() => pagesRef.current?.retry(), []);
  const loadMore = useCallback(() => pagesRef.current?.loadMore(), []);

  return useMemo((): PostCommentsView => {
    switch (snapshot.status) {
      case 'loading':
        return isOffline
          ? { status: 'error', message: OFFLINE_MESSAGE, retry }
          : { status: 'loading' };
      case 'denied':
        return { status: 'denied' };
      case 'error':
        return { status: 'error', message: toUserMessage(snapshot.error), retry };
      case 'ready':
        return {
          status: 'ready',
          comments: visibleComments(comments, hiddenAuthorIds),
          arrivedIds: arrivedCommentIds(comments, openedAt, uid),
          hasMore: snapshot.hasMore,
          isLoadingMore: snapshot.isLoadingMore,
          loadMoreError:
            snapshot.loadMoreError === null ? null : toUserMessage(snapshot.loadMoreError),
          loadMore: snapshot.loadMoreError === null ? loadMore : retry,
        };
    }
  }, [snapshot, comments, isOffline, retry, loadMore, hiddenAuthorIds, openedAt, uid]);
}
