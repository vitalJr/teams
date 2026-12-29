import { useCallback, useMemo } from 'react';
import { isPermissionDenied, OFFLINE_MESSAGE } from '../lib/errors';
import { reportListenerDenied } from '../lib/listener-denials';
import type { Unsubscribe } from '../lib/realtime';
import { useIsOffline } from './useConnection';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/**
 * Valor lido, ou `denied`: as regras cancelaram o listener (remoção, bloqueio
 * ou exclusão com a tela aberta, FR-SOC-002). O estado da conta vem das
 * outras escutas da tela (contatos, bloqueios, marcador).
 */
export type Guarded<T> = { access: 'allowed'; value: T } | { access: 'denied' };

type GuardedSource<T> = (
  onData: (value: T) => void,
  onError: (error: Error) => void,
) => Unsubscribe;

const NOT_SUBSCRIBED = () => undefined;

/**
 * Listener social (BR-SOC-001): `permission_denied` vira `denied` e é avisado
 * à checagem de conta excluída (V10). Sem conexão na primeira carga o RTDB
 * não responde: vira erro com "Tentar de novo" (design social §4).
 * `source` deve ser estável (useCallback); `isEnabled` falso não liga nada.
 */
export function useGuardedSubscription<T>(
  source: GuardedSource<T>,
  isEnabled = true,
): SubscriptionResult<Guarded<T>> {
  const isOffline = useIsOffline();
  const subscription = useSubscription(
    useCallback<Subscribe<Guarded<T>>>(
      (onData, onError) => {
        if (!isEnabled) {
          return NOT_SUBSCRIBED;
        }
        return source(
          value => onData({ access: 'allowed', value }),
          error => {
            if (!isPermissionDenied(error)) {
              onError(error);
              return;
            }
            reportListenerDenied();
            onData({ access: 'denied' });
          },
        );
      },
      [source, isEnabled],
    ),
  );

  return useMemo(
    () =>
      subscription.status === 'loading' && isOffline
        ? { status: 'error', message: OFFLINE_MESSAGE, retry: subscription.retry }
        : subscription,
    [subscription, isOffline],
  );
}
