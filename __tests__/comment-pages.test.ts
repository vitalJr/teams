// Páginas de comentários ao vivo (STEP-SOC-06, A39, BR-SOC-013): 30 por vez,
// mais antigo primeiro, "Ver mais", item novo no fim e itens apagados somem.
import type { Comment } from '../src/lib/comments';
import {
  createCommentPages,
  type CommentPagesSnapshot,
} from '../src/modules/social/comment-pages';
import type { CommentCursor } from '../src/modules/social/comments.service';

type PageListener = {
  cursor: CommentCursor | null;
  onData: (comments: Comment[]) => void;
  onError: (error: Error) => void;
  unsubscribe: jest.Mock;
};

const comment = (index: number): Comment => ({
  id: `c${String(index).padStart(3, '0')}`,
  authorUid: 'bob',
  authorName: 'Bob',
  text: `Comentário ${index}`,
  createdAt: index,
});
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_unused, offset) => comment(from + offset));

let listeners: PageListener[];
let latest: CommentPagesSnapshot;

function setup() {
  listeners = [];
  const pages = createCommentPages({
    subscribePage: (cursor, onData, onError) => {
      const unsubscribe = jest.fn();
      listeners.push({ cursor, onData, onError, unsubscribe });
      return unsubscribe;
    },
    onChange: snapshot => {
      latest = snapshot;
    },
  });
  pages.start();
  return pages;
}

const ready = () => {
  if (latest.status !== 'ready') {
    throw new Error(`expected ready, got ${latest.status}`);
  }
  return latest;
};
const shownIds = () => ready().comments.map(item => item.id);
const denied = () => Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

describe('createCommentPages', () => {
  it('should start loading the first page without a cursor', () => {
    setup();

    expect(latest).toEqual({ status: 'loading' });
    expect(listeners[0]?.cursor).toBeNull();
  });

  it('should show all comments, oldest first, without "Ver mais" when there are 30 or fewer', () => {
    setup();
    listeners[0]!.onData([comment(2), comment(1)]);

    expect(shownIds()).toEqual(['c001', 'c002']);
    expect(ready().hasMore).toBe(false);
  });

  it('should show the 30 oldest of 70 and offer "Ver mais" (the 31st only signals more)', () => {
    setup();
    listeners[0]!.onData(range(1, 31));

    expect(shownIds()).toHaveLength(30);
    expect(shownIds()[29]).toBe('c030');
    expect(ready().hasMore).toBe(true);
  });

  it('should load the next 30 from the last shown comment', () => {
    const pages = setup();
    listeners[0]!.onData(range(1, 31));

    pages.loadMore();
    expect(listeners[1]?.cursor).toEqual(comment(30));
    expect(ready().isLoadingMore).toBe(true);

    listeners[1]!.onData(range(31, 61));
    expect(shownIds()).toHaveLength(60);
    expect(ready().hasMore).toBe(true);
    expect(ready().isLoadingMore).toBe(false);
  });

  it('should not open a page when there is nothing more', () => {
    const pages = setup();
    listeners[0]!.onData(range(1, 5));

    pages.loadMore();

    expect(listeners).toHaveLength(1);
  });

  it('should drop a comment deleted while the screen is open (live page)', () => {
    setup();
    listeners[0]!.onData(range(1, 3));
    listeners[0]!.onData([comment(1), comment(3)]);

    expect(shownIds()).toEqual(['c001', 'c003']);
  });

  it('should add a new comment at the end of the loaded list', () => {
    setup();
    listeners[0]!.onData(range(1, 2));
    listeners[0]!.onData(range(1, 3));

    expect(shownIds()).toEqual(['c001', 'c002', 'c003']);
  });

  it('should open the next page by itself when the complete last page fills with a new comment', () => {
    setup();
    listeners[0]!.onData(range(1, 30));
    listeners[0]!.onData(range(1, 31));

    expect(listeners).toHaveLength(2);
    expect(listeners[1]?.cursor).toEqual(comment(30));
    listeners[1]!.onData([comment(31)]);
    expect(shownIds()).toContain('c031');
  });

  it('should not repeat a comment that shifts into an earlier page after a deletion', () => {
    const pages = setup();
    listeners[0]!.onData(range(1, 31));
    pages.loadMore();
    listeners[1]!.onData(range(31, 40));
    listeners[0]!.onData([...range(2, 31), comment(32)]);

    expect(new Set(shownIds()).size).toBe(shownIds().length);
    expect(shownIds()).not.toContain('c001');
  });

  it('should report the first page error and start over on retry', () => {
    const pages = setup();
    listeners[0]!.onError(new Error('boom'));
    expect(latest.status).toBe('error');

    pages.retry();

    expect(listeners[0]?.unsubscribe).toHaveBeenCalled();
    expect(listeners).toHaveLength(2);
    expect(latest).toEqual({ status: 'loading' });
  });

  it('should keep the loaded comments when "Ver mais" fails and retry only that page', () => {
    const pages = setup();
    listeners[0]!.onData(range(1, 31));
    pages.loadMore();
    listeners[1]!.onError(new Error('offline'));

    expect(shownIds()).toHaveLength(30);
    expect(ready().loadMoreError?.message).toBe('offline');

    pages.retry();
    expect(listeners[2]?.cursor).toEqual(comment(30));
    expect(ready().isLoadingMore).toBe(true);
  });

  it('should become denied when the rules cancel the listener (access lost)', () => {
    setup();
    listeners[0]!.onData(range(1, 2));
    listeners[0]!.onError(denied());

    expect(latest).toEqual({ status: 'denied' });
  });

  it('should stop every page listener', () => {
    const pages = setup();
    listeners[0]!.onData(range(1, 31));
    pages.loadMore();

    pages.stop();

    expect(listeners.every(listener => listener.unsubscribe.mock.calls.length === 1)).toBe(true);
  });
});
