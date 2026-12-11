import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useReducer } from 'react';
import { useIsAppActive } from './useIsAppActive';

/**
 * Instante atual para textos relativos ("14:05" → "Ontem"). Sem timer: é lido a
 * cada render e a tela renderiza de novo ao ganhar foco e quando o app volta
 * para o primeiro plano (virada do dia, troca de fuso).
 */
export function useNow(): number {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const isAppActive = useIsAppActive();

  useFocusEffect(useCallback(() => refresh(), []));

  useEffect(() => {
    if (isAppActive) {
      refresh();
    }
  }, [isAppActive]);

  return Date.now();
}
