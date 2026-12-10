import { useEffect, useState } from 'react';
import { subscribeConnection } from '../modules/connection/connection.service';

/** Tempo desconectado antes de avisar, para a faixa não piscar (components.md §12). */
export const OFFLINE_NOTICE_DELAY_MS = 2000;

/** `true` quando o app está sem conexão há pelo menos 2 s. */
export function useIsOffline(): boolean {
  const [isConnected, setIsConnected] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => subscribeConnection(setIsConnected), []);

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
