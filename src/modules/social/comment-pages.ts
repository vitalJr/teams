// Páginas de comentários ao vivo (A39, FR-SOC-011, BR-SOC-013): mais antigo
// primeiro, 30 por vez. Cada página carregada fica escutando, então um
// comentário apagado some e um novo entra no fim da lista carregada sem
// recarregar. Quando a última página estava completa e enche com um
// comentário novo, a próxima abre sozinha (o novo continua aparecendo no fim).

import { COMMENT_PAGE_SIZE, compareOldestFirst, type Comment } from '../../lib/comments';
import { isPermissionDenied } from '../../lib/errors';
import type { Unsubscribe } from '../../lib/realtime';
import type { CommentCursor } from './comments.service';

export type CommentPagesSnapshot =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'error'; error: Error }
  | {
      status: 'ready';
      comments: Comment[];
      hasMore: boolean;
      isLoadingMore: boolean;
      loadMoreError: Error | null;
    };

type SubscribePage = (
  cursor: CommentCursor | null,
  onData: (comments: Comment[]) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

type Page = {
  cursor: CommentCursor | null;
  status: 'loading' | 'ready' | 'error';
  /** Os da página (até 30), mais antigo primeiro. */
  comments: Comment[];
  /** Veio o extra: há comentários depois desta página. */
  hasMoreAfter: boolean;
  /** Já chegou sem o extra: estava completa (o fim da lista). */
  wasComplete: boolean;
  error: Error | null;
  unsubscribe: Unsubscribe;
};

export type CommentPages = {
  start: () => void;
  /** "Ver mais comentários": abre a página depois da última. */
  loadMore: () => void;
  /** Primeira página com erro: recomeça; senão tenta de novo a última. */
  retry: () => void;
  stop: () => void;
};

export function createCommentPages({
  subscribePage,
  onChange,
}: {
  subscribePage: SubscribePage;
  onChange: (snapshot: CommentPagesSnapshot) => void;
}): CommentPages {
  let pages: Page[] = [];
  let isDenied = false;

  function snapshot(): CommentPagesSnapshot {
    const first = pages[0];
    if (isDenied) {
      return { status: 'denied' };
    }
    if (first === undefined || first.status === 'loading') {
      return { status: 'loading' };
    }
    if (first.status === 'error' && first.error !== null) {
      return { status: 'error', error: first.error };
    }
    const last = pages[pages.length - 1] ?? first;
    const byId = new Map<string, Comment>();
    pages.forEach(page =>
      page.comments.forEach(comment => byId.set(comment.id, comment)),
    );
    const isLastExtra = pages.length > 1;
    return {
      status: 'ready',
      comments: [...byId.values()].sort(compareOldestFirst),
      hasMore: last.status === 'ready' && last.hasMoreAfter,
      isLoadingMore: isLastExtra && last.status === 'loading',
      loadMoreError: isLastExtra && last.status === 'error' ? last.error : null,
    };
  }

  const notify = () => onChange(snapshot());

  function handleData(page: Page, comments: Comment[]) {
    const sorted = [...comments].sort(compareOldestFirst);
    const hasMoreAfter = sorted.length > COMMENT_PAGE_SIZE;
    const isLast = pages[pages.length - 1] === page;
    // Estava no fim e encheu com um comentário novo: abre a próxima.
    const shouldOpenNext = isLast && page.wasComplete && hasMoreAfter;
    page.status = 'ready';
    page.error = null;
    page.comments = sorted.slice(0, COMMENT_PAGE_SIZE);
    page.hasMoreAfter = hasMoreAfter;
    page.wasComplete = page.wasComplete || !hasMoreAfter;
    const cursor = page.comments[page.comments.length - 1];
    if (shouldOpenNext && cursor !== undefined) {
      openPage(cursor);
      return;
    }
    notify();
  }

  function handleError(page: Page, error: Error) {
    if (isPermissionDenied(error)) {
      isDenied = true;
    }
    page.status = 'error';
    page.error = error;
    notify();
  }

  function listen(page: Page) {
    page.unsubscribe = subscribePage(
      page.cursor,
      comments => handleData(page, comments),
      error => handleError(page, error),
    );
  }

  function openPage(cursor: CommentCursor | null) {
    const page: Page = {
      cursor,
      status: 'loading',
      comments: [],
      hasMoreAfter: false,
      wasComplete: false,
      error: null,
      unsubscribe: () => undefined,
    };
    pages = [...pages, page];
    notify();
    listen(page);
  }

  function stop() {
    pages.forEach(page => page.unsubscribe());
    pages = [];
    isDenied = false;
  }

  return {
    start: () => {
      stop();
      openPage(null);
    },
    loadMore: () => {
      const last = pages[pages.length - 1];
      const cursor = last?.comments[last.comments.length - 1];
      if (last?.status !== 'ready' || !last.hasMoreAfter || cursor === undefined) {
        return;
      }
      openPage(cursor);
    },
    retry: () => {
      const last = pages[pages.length - 1];
      if (last === undefined || pages.length <= 1 || isDenied) {
        stop();
        openPage(null);
        return;
      }
      if (last.status !== 'error') {
        return;
      }
      last.unsubscribe();
      last.status = 'loading';
      last.error = null;
      notify();
      listen(last);
    },
    stop,
  };
}
