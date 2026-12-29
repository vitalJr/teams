import { useCallback, useMemo } from 'react';
import { isPermissionDenied, OFFLINE_MESSAGE } from '../lib/errors';
import { reportListenerDenied } from '../lib/listener-denials';
import type { RichProfile } from '../lib/rich-profile';
import { subscribeSocialProfile } from '../modules/social/social-profile.service';
import { useIsOffline } from './useConnection';
import {
  useSubscription,
  type Subscribe,
  type SubscriptionResult,
} from './useSubscription';

/**
 * Perfil rico lido, ou `denied`: as regras cancelaram o listener (remoção,
 * bloqueio ou exclusão com a tela aberta, FR-SOC-002). O estado da conta
 * vem das outras escutas da tela (contatos, bloqueios, marcador).
 */
export type SocialProfileData =
  | { access: 'allowed'; profile: RichProfile | null }
  | { access: 'denied' };

/**
 * Perfil rico de `uid`, ao vivo (A31). `isEnabled` falso não liga o listener
 * (ex.: quem não é contato). Sem conexão na primeira carga o RTDB não
 * responde: vira erro com "Tentar de novo" (design social, SOC-01).
 */
export function useSocialProfile(
  uid: string,
  isEnabled = true,
): SubscriptionResult<SocialProfileData> {
  const isOffline = useIsOffline();
  const subscription = useSubscription(
    useCallback<Subscribe<SocialProfileData>>(
      (onData, onError) => {
        if (!isEnabled) {
          return () => undefined;
        }
        return subscribeSocialProfile(
          uid,
          profile => onData({ access: 'allowed', profile }),
          error => {
            if (!isPermissionDenied(error)) {
              onError(error);
              return;
            }
            // Também é o sinal de conta excluída em outro aparelho (V10).
            reportListenerDenied();
            onData({ access: 'denied' });
          },
        );
      },
      [uid, isEnabled],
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
