import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useReducer } from 'react';
import { useIsAppActive } from './useIsAppActive';

/**
 * Instante atual para textos relativos ("14:05" → "Ontem"). É lido a cada
 * render e a tela renderiza de novo ao ganhar foco e quando o app volta para o
 * primeiro plano (virada do dia, troca de fuso). Com `refreshIntervalMs`, também
 * a cada intervalo, para textos que mudam com a tela aberta ("há 1 minuto").
 */
export function useNow(refreshIntervalMs?: number): number {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const isAppActive = useIsAppActive();

  useFocusEffect(useCallback(() => refresh(), []));

  useEffect(() => {
    if (isAppActive) {
      refresh();
    }
  }, [isAppActive]);

  useEffect(() => {
    if (refreshIntervalMs === undefined || !isAppActive) {
      return undefined;
    }
    const timer = setInterval(refresh, refreshIntervalMs);
    return () => clearInterval(timer);
  }, [refreshIntervalMs, isAppActive]);

  return Date.now();
}
