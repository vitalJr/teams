import { useEffect } from 'react';
import {
  useAccountDeletionState,
  useOwnDeletionWatch,
} from '../hooks/useAccountDeletion';
import { clearReturnToConfirm } from '../modules/account/account-deletion.service';
import { navigationRef } from './navigationRef';

/** Resultado incerto sem marcador: Conta → Excluir conta → Confirmar, com o erro. */
function resetToConfirmFailed(): boolean {
  if (!navigationRef.isReady()) {
    return false;
  }
  navigationRef.reset({
    index: 2,
    routes: [
      { name: 'Home', params: { screen: 'Account' } },
      { name: 'DeleteAccount' },
      { name: 'DeleteAccountConfirm', params: { failed: true } },
    ],
  });
  clearReturnToConfirm();
  return true;
}

/**
 * Liga a exclusão da conta à sessão logada (STEP-DEL-02): ouve o próprio
 * marcador (outro aparelho, BR-DEL-012) e refaz a pilha na volta do
 * resultado incerto (BR-DEL-013). Não desenha nada.
 */
export function AccountDeletionWatcher({ uid }: { uid: string }) {
  useOwnDeletionWatch(uid);
  const { returnsToConfirm } = useAccountDeletionState();

  useEffect(() => {
    if (!returnsToConfirm || resetToConfirmFailed()) {
      return undefined;
    }
    // A navegação ainda montando (a sessão acabou de voltar para Home).
    return navigationRef.addListener('ready', resetToConfirmFailed);
  }, [returnsToConfirm]);

  return null;
}
