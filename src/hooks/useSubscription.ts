import { useCallback, useEffect, useMemo, useState } from 'react';
import { isPermissionDenied, toUserMessage } from '../lib/errors';
import { reportListenerDenied } from '../lib/listener-denials';
import type { Unsubscribe } from '../lib/realtime';

export type SubscriptionState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

/** Estado da assinatura + `retry()`, que liga o listener de novo (ex.: após um erro). */
export type SubscriptionResult<T> = SubscriptionState<T> & {
  retry: () => void;
};

export type Subscribe<T> = (
  onData: (data: T) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Liga um listener do Realtime Database ao ciclo de vida do componente.
 * `subscribe` deve ser estável (useCallback) — ele é a dependência do efeito.
 */
export function useSubscription<T>(
  subscribe: Subscribe<T>,
): SubscriptionResult<T> {
  const [state, setState] = useState<SubscriptionState<T>>({
    status: 'loading',
  });
  // Cada nova tentativa muda a chave e reexecuta o efeito.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ status: 'loading' });
    return subscribe(
      data => setState({ status: 'ready', data }),
      error => {
        if (isPermissionDenied(error)) {
          reportListenerDenied();
        }
        setState({ status: 'error', message: toUserMessage(error) });
      },
    );
  }, [subscribe, attempt]);

  const retry = useCallback(() => setAttempt(current => current + 1), []);

  return useMemo(() => ({ ...state, retry }), [state, retry]);
}
