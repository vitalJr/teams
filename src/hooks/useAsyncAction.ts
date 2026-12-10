import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '../lib/errors';

/** Executa uma ação assíncrona controlando "carregando" e a mensagem de erro. */
export function useAsyncAction<A extends unknown[]>(
  action: (...args: A) => Promise<void>,
) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (...args: A): Promise<boolean> => {
      setIsRunning(true);
      setError(null);
      try {
        await action(...args);
        return true;
      } catch (caught) {
        if (isMounted.current) {
          setError(toUserMessage(caught));
        }
        return false;
      } finally {
        if (isMounted.current) {
          setIsRunning(false);
        }
      }
    },
    [action],
  );

  return { run, isRunning, error, clearError: () => setError(null) };
}
