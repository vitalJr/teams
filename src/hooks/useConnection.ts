import { useCallback, useEffect, useRef, useState } from 'react';
import {
  subscribeConnection,
  subscribeServerTimeOffset,
} from '../modules/connection/connection.service';

/** Tempo desconectado antes de avisar, para a faixa não piscar (components.md §12). */
export const OFFLINE_NOTICE_DELAY_MS = 2000;

/** Estado atual da conexão com o Realtime Database, sem atraso. */
export function useIsConnected(): boolean {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => subscribeConnection(setIsConnected), []);

  return isConnected;
}

/** `true` quando o app está sem conexão há pelo menos 2 s. */
export function useIsOffline(): boolean {
  const isConnected = useIsConnected();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (isConnected) {
      setIsOffline(false);
      return undefined;
    }
    const timer = setTimeout(() => setIsOffline(true), OFFLINE_NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isConnected]);

  return isOffline;
}

/**
 * Hora do servidor estimada pelo aparelho (`Date.now()` + `.info/serverTimeOffset`),
 * lida na hora da chamada: para prazos conferidos ao tocar (BR-MSG-001).
 */
export function useServerNow(): () => number {
  const offset = useRef(0);

  useEffect(
    () =>
      subscribeServerTimeOffset(offsetMs => {
        offset.current = offsetMs;
      }),
    [],
  );

  return useCallback(() => Date.now() + offset.current, []);
}
