import { useCallback, useEffect, useRef, useState } from 'react';
import { AppError, toUserMessage, type AppErrorCode } from '../lib/errors';

type ActionError = { message: string; code: AppErrorCode | null };

/** Executa uma ação assíncrona controlando "carregando" e a mensagem de erro. */
export function useAsyncAction<A extends unknown[]>(
  action: (...args: A) => Promise<void>,
) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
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
          setError({
            message: toUserMessage(caught),
            code: caught instanceof AppError ? caught.code : null,
          });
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

  const clearError = useCallback(() => setError(null), []);

  return {
    run,
    isRunning,
    /** Mensagem pronta para exibir, ou `null`. */
    error: error?.message ?? null,
    /** Código do erro de domínio (`AppError`), ou `null` para os demais. */
    errorCode: error?.code ?? null,
    clearError,
  };
}
