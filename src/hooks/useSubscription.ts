import { useEffect, useState } from 'react';
import { toUserMessage } from '../lib/errors';
import type { Unsubscribe } from '../lib/realtime';

type SubscriptionState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

type Subscribe<T> = (
  onData: (data: T) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

/**
 * Liga um listener do Realtime Database ao ciclo de vida do componente.
 * `subscribe` deve ser estável (useCallback) — ele é a dependência do efeito.
 */
export function useSubscription<T>(
  subscribe: Subscribe<T>,
): SubscriptionState<T> {
  const [state, setState] = useState<SubscriptionState<T>>({
    status: 'loading',
  });

  useEffect(() => {
    setState({ status: 'loading' });
    return subscribe(
      data => setState({ status: 'ready', data }),
      error => setState({ status: 'error', message: toUserMessage(error) }),
    );
  }, [subscribe]);

  return state;
}
