import { createOutbox, failureActions } from '../src/lib/outbox';

type Item = { id: string };

const FAIL_AFTER_MS = 15000;
const DENIED = new Error('denied');

/** Deixa as promises encadeadas andarem, sem avançar o relógio falso. */
async function flushPromises() {
  for (let turn = 0; turn < 20; turn++) {
    await Promise.resolve();
  }
}

/** Gravação falsa: registra a ordem e só responde quando o teste mandar. */
function fakeServer() {
  const started: string[] = [];
  const pendingWrites = new Map<
    string,
    { confirm: () => void; reject: (error: unknown) => void }
  >();
  const write = (item: Item) => {
    started.push(item.id);
    return new Promise<void>((resolve, reject) => {
      pendingWrites.set(item.id, { confirm: resolve, reject });
    });
  };
  const confirm = (id: string) => pendingWrites.get(id)?.confirm();
  const reject = (id: string, error: unknown) =>
    pendingWrites.get(id)?.reject(error);
  return { started, write, confirm, reject };
}

type SetupOptions = {
  isConnected?: boolean;
  prepare?: (item: Item) => Promise<null>;
  isOnServer?: (item: Item) => Promise<boolean>;
  onFinalRejection?: (item: Item) => void;
};

function setup({
  isConnected = true,
  prepare = async () => null,
  isOnServer,
  onFinalRejection,
}: SetupOptions = {}) {
  const server = fakeServer();
  /** Ids que o servidor já tem com o mesmo autor. */
  const storedIds = new Set<string>();
  const checkServer = jest.fn(
    isOnServer ?? (async (item: Item) => storedIds.has(item.id)),
  );
  const outbox = createOutbox<Item, null>({
    prepare,
    write: server.write,
    isOnServer: checkServer,
    isFinalRejection: error => error === DENIED,
    onFinalRejection,
    failAfterMs: FAIL_AFTER_MS,
  });
  outbox.setConnected(isConnected);
  const entry = (id: string) =>
    outbox.getState().entries.find(candidate => candidate.item.id === id);
  const ids = () =>
    outbox.getState().entries.map(candidate => candidate.item.id);
  return { server, storedIds, checkServer, outbox, entry, ids };
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('createOutbox: sending', () => {
  it('should list an item as sending as soon as it is queued', () => {
    const { outbox, entry } = setup();

    outbox.enqueue({ id: 'a' });

    expect(entry('a')?.status).toBe('sending');
  });

  it('should notify subscribers when the state changes', () => {
    const { outbox } = setup();
    const listener = jest.fn();
    outbox.subscribe(listener);

    outbox.enqueue({ id: 'a' });

    expect(listener).toHaveBeenCalled();
  });

  it('should stop notifying after unsubscribing', () => {
    const { outbox } = setup();
    const listener = jest.fn();
    outbox.subscribe(listener)();

    outbox.enqueue({ id: 'a' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('should start the writes in the order the items were written, without waiting for confirmation', async () => {
    const { server, outbox, ids } = setup();

    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });
    await flushPromises();

    expect(server.started).toEqual(['a', 'b', 'c']);
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('should keep the order even when an earlier preparation is slower', async () => {
    const delays: Record<string, number> = { a: 30, b: 0, c: 10 };
    const { server, outbox } = setup({
      prepare: item =>
        new Promise(resolve =>
          setTimeout(() => resolve(null), delays[item.id]),
        ),
    });

    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });
    await jest.advanceTimersByTimeAsync(60);

    expect(server.started).toEqual(['a', 'b', 'c']);
  });

  it('should remove an item once the server confirms it', async () => {
    const { server, outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    await flushPromises();

    server.confirm('a');
    await flushPromises();

    expect(ids()).toEqual(['b']);
  });
});

describe('createOutbox: offline queue (Q-DLV-9)', () => {
  it('should hold items in the app while offline', async () => {
    const { server, outbox, ids } = setup({ isConnected: false });

    outbox.enqueue({ id: 'a' });
    await flushPromises();

    expect(server.started).toEqual([]);
    expect(ids()).toEqual(['a']);
  });

  it('should hand held items over in order when the connection comes back', async () => {
    const { server, outbox } = setup({ isConnected: false });
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });

    outbox.setConnected(true);
    await flushPromises();

    expect(server.started).toEqual(['a', 'b', 'c']);
  });

  it('should keep an item in the app when the connection drops while preparing it', async () => {
    const { server, outbox } = setup({
      prepare: () =>
        new Promise(resolve => setTimeout(() => resolve(null), 10)),
    });
    outbox.enqueue({ id: 'a' });

    outbox.setConnected(false);
    await jest.advanceTimersByTimeAsync(20);
    expect(server.started).toEqual([]);

    outbox.setConnected(true);
    await jest.advanceTimersByTimeAsync(20);
    expect(server.started).toEqual(['a']);
  });

  it('should never write a held message that was deleted, even after reconnecting', async () => {
    const { server, outbox, ids } = setup({ isConnected: false });
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    outbox.remove('b');
    outbox.setConnected(true);
    await flushPromises();

    expect(ids()).toEqual(['a', 'c']);
    expect(server.started).toEqual(['a', 'c']);
  });
});

describe('createOutbox: failure after the timeout (BR-DLV-002)', () => {
  it('should stay sending until the timeout', async () => {
    const { outbox, entry } = setup({ isConnected: false });
    outbox.enqueue({ id: 'a' });

    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS - 1);

    expect(entry('a')?.status).toBe('sending');
  });

  it('should become failed after 15 s without confirmation', async () => {
    const { outbox, entry } = setup({ isConnected: false });
    outbox.enqueue({ id: 'a' });

    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    expect(entry('a')).toEqual(
      expect.objectContaining({
        status: 'failed',
        rejection: null,
        canRetry: true,
        canDelete: true,
      }),
    );
  });

  it('should offer only retry for a failed message already handed to the SDK (Q-DLV-10)', async () => {
    const { outbox, entry } = setup();
    outbox.enqueue({ id: 'a' });

    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    expect(entry('a')).toEqual(
      expect.objectContaining({
        status: 'failed',
        canRetry: true,
        canDelete: false,
      }),
    );
  });

  it('should not delete a message already handed to the SDK', async () => {
    const { outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    outbox.remove('a');

    expect(ids()).toEqual(['a']);
  });

  it('should still become sent when the server confirms after the timeout (BR-DLV-004)', async () => {
    const { server, outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    server.confirm('a');
    await flushPromises();

    expect(ids()).toEqual([]);
  });

  it('should send a failed held message when the connection comes back (BR-DLV-004)', async () => {
    const { server, outbox } = setup({ isConnected: false });
    outbox.enqueue({ id: 'a' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    outbox.setConnected(true);
    await flushPromises();

    expect(server.started).toEqual(['a']);
  });
});

describe('createOutbox: retry (FR-DLV-003, BR-DLV-003)', () => {
  it('should put a handed-over message back to sending without writing it again', async () => {
    const { server, outbox, entry } = setup();
    outbox.enqueue({ id: 'a' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);

    outbox.retry('a');
    await flushPromises();

    expect(entry('a')?.status).toBe('sending');
    expect(server.started).toEqual(['a']);
  });

  it('should restart the 15 s timer on retry', async () => {
    const { outbox, entry } = setup();
    outbox.enqueue({ id: 'a' });
    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS);
    outbox.retry('a');

    await jest.advanceTimersByTimeAsync(FAIL_AFTER_MS - 1);
    expect(entry('a')?.status).toBe('sending');
    await jest.advanceTimersByTimeAsync(1);
    expect(entry('a')?.status).toBe('failed');
  });

  it('should fail right away when the write is rejected, offering retry and delete', async () => {
    const { server, outbox, entry } = setup();
    const error = new Error('network');
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    server.reject('a', error);
    await flushPromises();

    expect(entry('a')).toEqual(
      expect.objectContaining({
        status: 'failed',
        rejection: error,
        canRetry: true,
        canDelete: true,
      }),
    );
  });

  it('should become sent without writing again when the message is already on the server', async () => {
    const { server, storedIds, outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', new Error('network'));
    await flushPromises();
    storedIds.add('a');

    outbox.retry('a');
    await flushPromises();

    expect(ids()).toEqual([]);
    expect(server.started).toEqual(['a']);
  });

  it('should write again with the same id when the message is not on the server', async () => {
    const { server, outbox } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', new Error('network'));
    await flushPromises();

    outbox.retry('a');
    await flushPromises();

    expect(server.started).toEqual(['a', 'a']);
  });

  it('should write again when the server check fails', async () => {
    const { server, outbox } = setup({
      isOnServer: async () => {
        throw new Error('timeout');
      },
    });
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', new Error('network'));
    await flushPromises();

    outbox.retry('a');
    await flushPromises();

    expect(server.started).toEqual(['a', 'a']);
  });

  it('should not check the server on retry when nothing was ever written', async () => {
    const preparations = [
      () => Promise.reject(new Error('no profile')),
      () => Promise.resolve(null),
    ];
    const { server, checkServer, outbox, entry } = setup({
      prepare: () => (preparations.shift() ?? (() => Promise.resolve(null)))(),
    });
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    expect(entry('a')?.status).toBe('failed');

    outbox.retry('a');
    await flushPromises();

    expect(checkServer).not.toHaveBeenCalled();
    expect(server.started).toEqual(['a']);
  });
});

describe('createOutbox: rejection by permission', () => {
  it('should fail without retry and show the reason when the message is not on the server', async () => {
    const { server, outbox, entry } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    server.reject('a', DENIED);
    await flushPromises();

    expect(entry('a')).toEqual(
      expect.objectContaining({
        status: 'failed',
        rejection: DENIED,
        canRetry: false,
        canDelete: true,
      }),
    );
  });

  it('should ignore retry on a message rejected by permission', async () => {
    const { server, outbox, entry } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', DENIED);
    await flushPromises();

    outbox.retry('a');
    await flushPromises();

    expect(entry('a')?.status).toBe('failed');
    expect(server.started).toEqual(['a']);
  });

  it('should become sent when a resend is rejected because the message is already mine on the server (S-DLV-8)', async () => {
    const { server, storedIds, outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    storedIds.add('a');

    server.reject('a', DENIED);
    await flushPromises();

    expect(ids()).toEqual([]);
  });

  it('should let the user delete a message rejected by permission', async () => {
    const { server, outbox, ids } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', DENIED);
    await flushPromises();

    outbox.remove('a');

    expect(ids()).toEqual([]);
  });
});

describe('createOutbox: final rejection notice', () => {
  it('should report a final rejection of a message that is not on the server', async () => {
    const onFinalRejection = jest.fn();
    const { server, outbox } = setup({ onFinalRejection });
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    server.reject('a', DENIED);
    await flushPromises();

    expect(onFinalRejection).toHaveBeenCalledTimes(1);
    expect(onFinalRejection).toHaveBeenCalledWith({ id: 'a' });
  });

  it('should not report a rejected resend of a message already on the server', async () => {
    const onFinalRejection = jest.fn();
    const { server, storedIds, outbox } = setup({ onFinalRejection });
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    storedIds.add('a');

    server.reject('a', DENIED);
    await flushPromises();

    expect(onFinalRejection).not.toHaveBeenCalled();
  });

  it('should not report a failure that can be retried', async () => {
    const onFinalRejection = jest.fn();
    const { server, outbox } = setup({ onFinalRejection });
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    server.reject('a', new Error('network'));
    await flushPromises();

    expect(onFinalRejection).not.toHaveBeenCalled();
  });
});

describe('createOutbox: clear', () => {
  it('should drop everything without reporting a failure', async () => {
    const { server, outbox } = setup();
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    outbox.clear();
    server.reject('a', new Error('denied'));
    await flushPromises();

    expect(outbox.getState()).toEqual({ entries: [] });
  });

  it('should not start writes that were still waiting when the queue was cleared', async () => {
    const { server, outbox } = setup({
      prepare: () =>
        new Promise(resolve => setTimeout(() => resolve(null), 10)),
    });
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });

    outbox.clear();
    await jest.advanceTimersByTimeAsync(40);

    expect(server.started).toEqual([]);
  });
});

describe('failureActions', () => {
  it('should offer nothing while sending', () => {
    expect(
      failureActions({
        stage: 'held',
        status: 'sending',
        isFinalRejection: false,
      }),
    ).toEqual({ canRetry: false, canDelete: false });
  });

  it('should offer retry and delete for a failed message kept in the app', () => {
    expect(
      failureActions({
        stage: 'held',
        status: 'failed',
        isFinalRejection: false,
      }),
    ).toEqual({ canRetry: true, canDelete: true });
  });

  it('should offer only delete after a rejection by permission', () => {
    expect(
      failureActions({
        stage: 'settled',
        status: 'failed',
        isFinalRejection: true,
      }),
    ).toEqual({ canRetry: false, canDelete: true });
  });
});
