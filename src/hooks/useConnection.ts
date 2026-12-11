import { useEffect, useState } from 'react';
import { subscribeConnection } from '../modules/connection/connection.service';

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
