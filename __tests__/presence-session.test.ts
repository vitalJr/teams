import { createPresenceSession } from '../src/modules/presence/presence-session';

type Listener = (value: boolean) => void;

/** Sessão com dependências falsas; `log` guarda as gravações na ordem. */
function setup({ isForeground = true } = {}) {
  const log: string[] = [];
  let connectionListener: Listener = () => undefined;
  let foregroundListener: Listener = () => undefined;
  let nextId = 0;
  const unsubscribeConnection = jest.fn();
  const unsubscribeForeground = jest.fn();
  const deps = {
    newConnectionId: () => `conn${++nextId}`,
    goOnline: jest.fn(async (connId: string, isStillWanted: () => boolean) => {
      log.push(`onDisconnect ${connId}`);
      await Promise.resolve();
      if (isStillWanted()) {
        log.push(`online ${connId}`);
      }
    }),
    goOffline: jest.fn(async (connId: string) => {
      log.push(`offline ${connId}`);
    }),
    subscribeConnection: (listener: Listener) => {
      connectionListener = listener;
      return unsubscribeConnection;
    },
    subscribeForeground: (listener: Listener) => {
      foregroundListener = listener;
      return unsubscribeForeground;
    },
    isForeground,
  };
  const session = createPresenceSession(deps);
  return {
    session,
    deps,
    log,
    unsubscribeConnection,
    unsubscribeForeground,
    setConnected: (value: boolean) => connectionListener(value),
    setForeground: (value: boolean) => foregroundListener(value),
  };
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe('createPresenceSession', () => {
  it('should register onDisconnect before writing the connection (W26)', async () => {
    const { setConnected, log } = setup();

    setConnected(true);
    await flush();

    expect(log).toEqual(['onDisconnect conn1', 'online conn1']);
  });

  it('should not go online while the app is in the background', async () => {
    const { setConnected, deps } = setup({ isForeground: false });

    setConnected(true);
    await flush();

    expect(deps.goOnline).not.toHaveBeenCalled();
  });

  it('should go offline when the app goes to the background (W26b)', async () => {
    const { setConnected, setForeground, log } = setup();
    setConnected(true);
    await flush();

    setForeground(false);
    await flush();

    expect(log).toEqual([
      'onDisconnect conn1',
      'online conn1',
      'offline conn1',
    ]);
  });

  it('should use a new connection id when coming back to the foreground', async () => {
    const { setConnected, setForeground, log } = setup();
    setConnected(true);
    await flush();
    setForeground(false);
    setForeground(true);
    await flush();

    // A fila mantém a ordem: o cancel() do W26b vem antes do novo onDisconnect.
    expect(log).toEqual([
      'onDisconnect conn1',
      'online conn1',
      'offline conn1',
      'onDisconnect conn2',
      'online conn2',
    ]);
  });

  it('should not write when the connection drops (the server runs onDisconnect)', async () => {
    const { setConnected, deps } = setup();
    setConnected(true);
    await flush();

    setConnected(false);
    await flush();

    expect(deps.goOffline).not.toHaveBeenCalled();
  });

  it('should go online with a new connection id after reconnecting', async () => {
    const { setConnected, log } = setup();
    setConnected(true);
    await flush();
    setConnected(false);

    setConnected(true);
    await flush();

    expect(log).toEqual([
      'onDisconnect conn1',
      'online conn1',
      'onDisconnect conn2',
      'online conn2',
    ]);
  });

  it('should skip writing a connection that is no longer wanted', async () => {
    const { setConnected, log } = setup();

    setConnected(true);
    setConnected(false); // caiu antes de o servidor responder ao onDisconnect
    await flush();

    expect(log).toEqual(['onDisconnect conn1']);
  });

  it('should go offline without writing the connection when backgrounded mid-way', async () => {
    const { setConnected, setForeground, log } = setup();

    setConnected(true);
    setForeground(false);
    await flush();

    expect(log).toEqual(['onDisconnect conn1', 'offline conn1']);
  });

  it('should keep going after a failed write', async () => {
    const { setConnected, setForeground, deps, log } = setup();
    deps.goOnline.mockRejectedValueOnce(new Error('PERMISSION_DENIED'));
    setConnected(true);
    await flush();

    setForeground(false);
    await flush();

    expect(log).toEqual(['offline conn1']);
  });

  describe('end (sign out)', () => {
    it('should write offline before resolving when connected', async () => {
      const { session, setConnected, log } = setup();
      setConnected(true);
      await flush();

      await session.end(3000);

      expect(log).toEqual([
        'onDisconnect conn1',
        'online conn1',
        'offline conn1',
      ]);
    });

    it('should not write anything without a connection', async () => {
      const { session, setConnected, deps } = setup();
      setConnected(true);
      await flush();
      setConnected(false);

      await session.end(3000);

      expect(deps.goOffline).not.toHaveBeenCalled();
    });

    it('should not wait more than the limit when the write hangs', async () => {
      jest.useFakeTimers();
      try {
        const { session, setConnected, deps } = setup();
        setConnected(true);
        deps.goOffline.mockReturnValueOnce(new Promise(() => undefined));

        const ending = session.end(3000);
        await jest.advanceTimersByTimeAsync(3000);

        await expect(ending).resolves.toBeUndefined();
      } finally {
        jest.useRealTimers();
      }
    });

    it('should close the listeners and ignore later events', async () => {
      const {
        session,
        setConnected,
        setForeground,
        deps,
        unsubscribeConnection,
        unsubscribeForeground,
      } = setup();

      await session.end(3000);
      setConnected(true);
      setForeground(true);
      await flush();

      expect(unsubscribeConnection).toHaveBeenCalledTimes(1);
      expect(unsubscribeForeground).toHaveBeenCalledTimes(1);
      expect(deps.goOnline).not.toHaveBeenCalled();
    });
  });

  describe('stop (session ended without sign out)', () => {
    it('should write offline when stopped while online and connected', async () => {
      const { session, setConnected, log } = setup();
      setConnected(true);
      await flush();

      session.stop();
      await flush();

      expect(log).toEqual([
        'onDisconnect conn1',
        'online conn1',
        'offline conn1',
      ]);
    });

    it('should not write when stopped without a connection', async () => {
      const { session, setConnected, deps } = setup();
      setConnected(true);
      await flush();
      setConnected(false);

      session.stop();
      await flush();

      expect(deps.goOffline).not.toHaveBeenCalled();
    });

    it('should close the listeners only once and ignore later events', async () => {
      const {
        session,
        setConnected,
        deps,
        unsubscribeConnection,
        unsubscribeForeground,
      } = setup();
      setConnected(true);
      await flush();

      session.stop();
      session.stop();
      await session.end(3000);
      setConnected(true);
      await flush();

      expect(unsubscribeConnection).toHaveBeenCalledTimes(1);
      expect(unsubscribeForeground).toHaveBeenCalledTimes(1);
      expect(deps.goOffline).toHaveBeenCalledTimes(1);
      expect(deps.goOnline).toHaveBeenCalledTimes(1);
    });
  });
});
