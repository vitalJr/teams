import { useEffect, useSyncExternalStore } from 'react';
import { onListenerDenied } from '../lib/listener-denials';
import {
  checkUncertainDeletion,
  getAccountDeletionState,
  recheckOwnDeletion,
  stopUncertainCheck,
  subscribeAccountDeletion,
  watchOwnDeletion,
  type AccountDeletionState,
} from '../modules/account/account-deletion.service';
import { useIsConnected } from './useConnection';

/** Estado da exclusão da conta (tela da sessão, aviso do Login). */
export function useAccountDeletionState(): AccountDeletionState {
  return useSyncExternalStore(
    subscribeAccountDeletion,
    getAccountDeletionState,
  );
}

/**
 * Resultado incerto (BR-DEL-013): confere ao abrir a tela e a cada volta da
 * conexão; sem conexão, o "Verificando…" some.
 */
export function useUncertainDeletionCheck(uid: string): void {
  const isConnected = useIsConnected();

  useEffect(() => {
    if (!isConnected) {
      stopUncertainCheck();
      return;
    }
    checkUncertainDeletion(uid).catch(error => console.error(error));
  }, [isConnected, uid]);
}

/**
 * Outro aparelho (BR-DEL-012): ouve o próprio marcador durante a sessão e,
 * como reforço, confere o marcador quando um listener é negado (V10).
 */
export function useOwnDeletionWatch(uid: string): void {
  useEffect(() => watchOwnDeletion(uid), [uid]);

  useEffect(
    () =>
      onListenerDenied(() => {
        recheckOwnDeletion(uid).catch(error => console.error(error));
      }),
    [uid],
  );
}
