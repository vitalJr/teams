import {
  absorbLive,
  compareMessages,
  historyEdgeStatus,
  INITIAL_HISTORY,
  mergeMessages,
  pageFailed,
  pageLoaded,
  replaceOlderMessage,
  startLoading,
  toOlderPage,
  withPending,
  type MessageHistory,
} from '../src/lib/message-history';

type M = { id: string; createdAt: number; text?: string };

const msg = (id: string, createdAt: number, text?: string): M => ({
  id,
  createdAt,
  text,
});
const ids = (messages: readonly M[]) => messages.map(m => m.id);
const initial = (): MessageHistory<M> => INITIAL_HISTORY;

describe('compareMessages', () => {
  it('should order by createdAt', () => {
    expect(compareMessages(msg('b', 1), msg('a', 2))).toBeLessThan(0);
  });

  it('should break createdAt ties by key, like the database', () => {
    expect(compareMessages(msg('-Na', 5), msg('-Nb', 5))).toBeLessThan(0);
    expect(compareMessages(msg('-Nb', 5), msg('-Na', 5))).toBeGreaterThan(0);
  });
});

describe('mergeMessages', () => {
  it('should merge in chronological order without duplicates', () => {
    const merged = mergeMessages(
      [msg('a', 1), msg('b', 2)],
      [msg('b', 2), msg('c', 3)],
    );
    expect(ids(merged)).toEqual(['a', 'b', 'c']);
  });

  it('should keep the newer version of a repeated message', () => {
    const merged = mergeMessages([msg('a', 1, 'old')], [msg('a', 1, 'new')]);
    expect(merged).toEqual([msg('a', 1, 'new')]);
  });
});

describe('toOlderPage', () => {
  it('should drop the cursor, which endAt includes', () => {
    const page = toOlderPage([msg('a', 1), msg('cur', 2)], 'cur', 2, 50);
    expect(ids(page.messages)).toEqual(['a']);
  });

  it('should report more when more than a page was read', () => {
    expect(toOlderPage([], 'cur', 51, 50).hasMore).toBe(true);
  });

  it('should report the start when a page or less was read', () => {
    expect(toOlderPage([], 'cur', 50, 50).hasMore).toBe(false);
  });
});

describe('historyEdgeStatus', () => {
  it('should show the start right away for a chat shorter than a page', () => {
    expect(historyEdgeStatus(initial(), 49, 50)).toBe('start');
  });

  it('should allow loading older messages when the first page is full', () => {
    expect(historyEdgeStatus(initial(), 50, 50)).toBe('more');
  });

  it('should show loading while an older page is requested', () => {
    const loading = startLoading(initial(), [msg('a', 1)]);
    expect(historyEdgeStatus(loading, 1, 50)).toBe('loading');
  });

  it('should show the error when the older page fails', () => {
    const failed = pageFailed(startLoading(initial(), [msg('a', 1)]));
    expect(historyEdgeStatus(failed, 1, 50)).toBe('error');
  });
});

describe('paging state', () => {
  it('should show the start when the last page has no more', () => {
    const history = pageLoaded(startLoading(initial(), []), {
      messages: [msg('a', 1)],
      hasMore: false,
    });
    expect(history.status).toBe('start');
    expect(ids(history.older)).toEqual(['a']);
  });

  it('should keep loading allowed when the page was full', () => {
    const history = pageLoaded(startLoading(initial(), []), {
      messages: [msg('a', 1)],
      hasMore: true,
    });
    expect(history.status).toBe('more');
  });

  it('should not keep live messages before paging starts', () => {
    const history = initial();
    expect(absorbLive(history, [msg('a', 1)])).toBe(history);
  });

  it('should keep a message that leaves the live page after paging started', () => {
    // Página em tempo real [b, c]; carregou [a]; chega d e b sai da consulta.
    let history = startLoading(initial(), [msg('b', 2), msg('c', 3)]);
    history = pageLoaded(history, { messages: [msg('a', 1)], hasMore: false });
    const live = [msg('c', 3), msg('d', 4)];
    history = absorbLive(history, live);

    expect(ids(mergeMessages(history.older, live))).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
  });

  it('should reach all 230 messages in 4 loads without gaps or repeats when createdAt ties', () => {
    // De 3 em 3 com o mesmo createdAt; `fetchBefore` imita a consulta do banco.
    const all = Array.from({ length: 230 }, (_, i) =>
      msg(`k${String(i).padStart(3, '0')}`, Math.floor(i / 3)),
    );
    const pageSize = 50;
    const fetchBefore = (cursor: M) => {
      const upTo = all.filter(m => compareMessages(m, cursor) <= 0);
      const read = upTo.slice(-(pageSize + 1));
      return toOlderPage(read, cursor.id, read.length, pageSize);
    };

    const live = all.slice(-pageSize);
    let history = initial();
    let loads = 0;
    let oldest = live[0];
    while (
      historyEdgeStatus(history, live.length, pageSize) === 'more' &&
      oldest !== undefined
    ) {
      history = pageLoaded(startLoading(history, live), fetchBefore(oldest));
      oldest = mergeMessages(history.older, live)[0];
      loads += 1;
    }

    expect(loads).toBe(4);
    expect(ids(mergeMessages(history.older, live))).toEqual(ids(all));
  });
});

describe('withPending', () => {
  const pend = (message: M) => ({ message, delivery: 'sending' });

  it('should add my pending messages at the end, marked as pending', () => {
    const merged = withPending([msg('a', 1), msg('b', 2)], [pend(msg('p', 3))]);

    expect(merged.map(message => [message.id, message.delivery])).toEqual([
      ['a', undefined],
      ['b', undefined],
      ['p', 'sending'],
    ]);
  });

  it('should keep the order of pending messages written in the same millisecond', () => {
    const merged = withPending(
      [],
      [pend(msg('-N1', 5)), pend(msg('-N2', 5)), pend(msg('-N3', 5))],
    );

    expect(ids(merged)).toEqual(['-N1', '-N2', '-N3']);
  });

  it('should use the database version (server time) of a message still pending', () => {
    const merged = withPending(
      [msg('p', 9, 'server')],
      [pend(msg('p', 3, 'local'))],
    );

    expect(merged).toEqual([{ ...msg('p', 9, 'server'), delivery: 'sending' }]);
  });

  it('should mark a confirmed message as no longer pending', () => {
    const merged = withPending<M, string>([msg('p', 9)], []);

    expect(merged).toEqual([{ ...msg('p', 9), delivery: undefined }]);
  });

  it('should merge pending messages after older loaded pages', () => {
    const history = pageLoaded(startLoading(initial(), [msg('c', 3)]), {
      messages: [msg('a', 1), msg('b', 2)],
      hasMore: false,
    });

    const merged = withPending(mergeMessages(history.older, [msg('c', 3)]), [
      pend(msg('p', 4)),
    ]);

    expect(ids(merged)).toEqual(['a', 'b', 'c', 'p']);
  });
});

describe('replaceOlderMessage (A14)', () => {
  it('should replace a loaded older message with its new version', () => {
    const history = { ...initial(), older: [msg('a', 1, 'oi'), msg('b', 2)] };

    const next = replaceOlderMessage(history, msg('a', 1, 'editada'));

    expect(next.older.map(message => message.text)).toEqual([
      'editada',
      undefined,
    ]);
  });

  it('should keep the same history when the message is not loaded', () => {
    const history = { ...initial(), older: [msg('a', 1)] };

    expect(replaceOlderMessage(history, msg('z', 9))).toBe(history);
  });
});
