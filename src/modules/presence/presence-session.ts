import type { Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';

export type PresenceSessionDeps = {
  /** Chave nova para cada (re)conexão (W26). */
  newConnectionId: () => string;
  /** W26. `isStillWanted` diz se a conexão ainda deve ser gravada. */
  goOnline: (connId: string, isStillWanted: () => boolean) => Promise<void>;
  /** W26b. */
  goOffline: (connId: string) => Promise<void>;
  subscribeConnection: (
    onChange: (isConnected: boolean) => void,
  ) => Unsubscribe;
  subscribeForeground: (
    onChange: (isForeground: boolean) => void,
  ) => Unsubscribe;
  isForeground: boolean;
};

export type PresenceSession = {
  /** Para de escutar e grava offline em segundo plano, sem esperar. */
  stop: () => void;
  /** Sair da conta: grava offline se houver conexão, esperando no máximo `timeoutMs`. */
  end: (timeoutMs: number) => Promise<void>;
};

/**
 * Online enquanto o app está em primeiro plano e conectado (BR-PRS-001).
 * As gravações rodam em fila, na ordem dos eventos: o `cancel()` do W26b nunca
 * cancela o `onDisconnect` de uma conexão registrada depois dele.
 */
export function createPresenceSession(
  deps: PresenceSessionDeps,
): PresenceSession {
  let isConnected = false;
  let isForeground = deps.isForeground;
  let isStopped = false;
  let connId: string | null = null;
  let queue: Promise<void> = Promise.resolve();

  // Uma gravação que falha não trava as seguintes; o próximo evento tenta de novo.
  const enqueue = (operation: () => Promise<void>): Promise<void> => {
    queue = queue.then(operation).catch(() => undefined);
    return queue;
  };

  const sync = () => {
    if (isStopped) {
      return;
    }
    const shouldBeOnline = isConnected && isForeground;
    if (shouldBeOnline && connId === null) {
      const newId = deps.newConnectionId();
      connId = newId;
      enqueue(() => deps.goOnline(newId, () => connId === newId));
      return;
    }
    if (!shouldBeOnline && connId !== null) {
      const oldId = connId;
      connId = null;
      // Sem conexão, o servidor roda o `onDisconnect` (≤ 60 s): nada a gravar.
      if (isConnected) {
        enqueue(() => deps.goOffline(oldId));
      }
    }
  };

  const unsubscribeConnection = deps.subscribeConnection(isConnectedNow => {
    isConnected = isConnectedNow;
    sync();
  });
  const unsubscribeForeground = deps.subscribeForeground(isForegroundNow => {
    isForeground = isForegroundNow;
    sync();
  });

  /**
   * Encerra a sessão uma única vez. Conectado e online, grava offline (W26b)
   * para não deixar a conexão "online" no servidor enquanto o socket segue aberto.
   */
  const finish = (): Promise<void> => {
    if (isStopped) {
      return Promise.resolve();
    }
    const lastId = connId;
    isStopped = true;
    connId = null;
    unsubscribeConnection();
    unsubscribeForeground();
    // Sem conexão a gravação ficaria na fila; o servidor roda o `onDisconnect`.
    if (lastId === null || !isConnected) {
      return Promise.resolve();
    }
    return enqueue(() => deps.goOffline(lastId));
  };

  const stop = () => {
    finish();
  };

  const end = async (timeoutMs: number) => {
    await withTimeout(finish(), timeoutMs).catch(() => undefined);
  };

  return { stop, end };
}
