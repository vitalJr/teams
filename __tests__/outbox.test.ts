import { createOutbox } from '../src/lib/outbox';

type Item = { id: string };

const flushPromises = () =>
  new Promise<void>(resolve => setImmediate(() => resolve()));

/** Gravação falsa: registra a ordem e só confirma quando o teste mandar. */
function fakeServer() {
  const started: string[] = [];
  const pending = new Map<
    string,
    { confirm: () => void; reject: (e: unknown) => void }
  >();
  const write = (item: Item) => {
    started.push(item.id);
    return new Promise<void>((resolve, reject) => {
      pending.set(item.id, { confirm: resolve, reject });
    });
  };
  const confirm = (id: string) => pending.get(id)?.confirm();
  const reject = (id: string, error: unknown) => pending.get(id)?.reject(error);
  return { started, write, confirm, reject };
}

const ids = (items: readonly Item[]) => items.map(item => item.id);

describe('createOutbox', () => {
  it('should list an item as pending as soon as it is queued', () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });

    outbox.enqueue({ id: 'a' });

    expect(ids(outbox.getState().pending)).toEqual(['a']);
  });

  it('should notify subscribers when the state changes', () => {
    const outbox = createOutbox({
      prepare: async () => null,
      write: fakeServer().write,
    });
    const listener = jest.fn();
    outbox.subscribe(listener);

    outbox.enqueue({ id: 'a' });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should stop notifying after unsubscribing', () => {
    const outbox = createOutbox({
      prepare: async () => null,
      write: fakeServer().write,
    });
    const listener = jest.fn();
    outbox.subscribe(listener)();

    outbox.enqueue({ id: 'a' });

    expect(listener).not.toHaveBeenCalled();
  });

  it('should start the writes in the order the items were written, without waiting for confirmation', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });

    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });
    await flushPromises();

    expect(server.started).toEqual(['a', 'b', 'c']);
    expect(ids(outbox.getState().pending)).toEqual(['a', 'b', 'c']);
  });

  it('should keep the order even when an earlier preparation is slower', async () => {
    const server = fakeServer();
    const delays: Record<string, number> = { a: 30, b: 0, c: 10 };
    const outbox = createOutbox({
      prepare: (item: Item) =>
        new Promise(resolve => setTimeout(resolve, delays[item.id])),
      write: server.write,
    });

    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    outbox.enqueue({ id: 'c' });
    await new Promise(resolve => setTimeout(resolve, 60));

    expect(server.started).toEqual(['a', 'b', 'c']);
  });

  it('should remove an item once the server confirms it', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    await flushPromises();

    server.confirm('a');
    await flushPromises();

    expect(ids(outbox.getState().pending)).toEqual(['b']);
  });

  it('should report a rejected write and remove it from the pending list', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });
    const error = new Error('denied');
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    server.reject('a', error);
    await flushPromises();

    expect(outbox.getState()).toEqual({
      pending: [],
      lastFailure: { item: { id: 'a' }, error },
    });
  });

  it('should report a failed preparation and still send the next item', async () => {
    const server = fakeServer();
    const error = new Error('no profile');
    const outbox = createOutbox({
      prepare: async (item: Item) => {
        if (item.id === 'a') {
          throw error;
        }
        return null;
      },
      write: server.write,
    });

    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });
    await flushPromises();

    expect(server.started).toEqual(['b']);
    expect(outbox.getState().lastFailure?.error).toBe(error);
  });

  it('should clear the last failure when a new item is queued', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });
    outbox.enqueue({ id: 'a' });
    await flushPromises();
    server.reject('a', new Error('denied'));
    await flushPromises();

    outbox.enqueue({ id: 'b' });

    expect(outbox.getState().lastFailure).toBeNull();
  });

  it('should drop everything on clear without reporting a failure', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: async () => null,
      write: server.write,
    });
    outbox.enqueue({ id: 'a' });
    await flushPromises();

    outbox.clear();
    server.reject('a', new Error('denied'));
    await flushPromises();

    expect(outbox.getState()).toEqual({ pending: [], lastFailure: null });
  });

  it('should not start writes that were still waiting when the queue was cleared', async () => {
    const server = fakeServer();
    const outbox = createOutbox({
      prepare: () => new Promise(resolve => setTimeout(resolve, 10)),
      write: server.write,
    });
    outbox.enqueue({ id: 'a' });
    outbox.enqueue({ id: 'b' });

    outbox.clear();
    await new Promise(resolve => setTimeout(resolve, 40));

    expect(server.started).toEqual([]);
  });
});
