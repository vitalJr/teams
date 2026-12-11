import { useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { completeProfile } from '../modules/auth/auth.service';
import { useAsyncAction } from './useAsyncAction';
import { useIsConnected } from './useConnection';
import { useProfile } from './useProfile';

/** Gravação do "Complete seu cadastro" (FR-SEC-004). */
export function useCompleteProfile() {
  const { markComplete } = useProfile();
  const isConnected = useIsConnected();
  const { run, isRunning, error, clearError } = useAsyncAction(completeProfile);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const submit = async (name: string) => {
    // Offline o update() fica na fila: avisa sem gravar. Se a queda ainda não
    // foi percebida, o tempo limite do serviço mostra a mesma mensagem.
    if (!isConnected) {
      clearError();
      setOfflineError(OFFLINE_MESSAGE);
      return;
    }
    setOfflineError(null);
    if (await run({ name })) {
      // O RootNavigator troca para a Home sozinho.
      markComplete();
    }
  };

  return { submit, isRunning, error: offlineError ?? error };
}
