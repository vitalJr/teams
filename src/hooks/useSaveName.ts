import { useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { updateMyName } from '../modules/profile/profile.service';
import { useAsyncAction } from './useAsyncAction';
import { useIsConnected } from './useConnection';

/** Gravação do nome em Editar perfil (FR-PRF-001, BR-PRF-008). */
export function useSaveName() {
  const isConnected = useIsConnected();
  const { run, isRunning, error, clearError } = useAsyncAction(updateMyName);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  // Guarda síncrona: `isRunning` só muda no próximo render, e "concluído" no
  // teclado + toque no botão no mesmo quadro gravariam duas vezes.
  const isSaving = useRef(false);

  const save = async (name: string) => {
    if (isSaving.current) {
      return;
    }
    clearError();
    // Offline o update() fica na fila: avisa sem gravar (BR-PRF-008).
    if (!isConnected) {
      setOfflineError(OFFLINE_MESSAGE);
      return;
    }
    setOfflineError(null);
    isSaving.current = true;
    const isSuccess = await run({ name });
    // Depois do sucesso continua travado: a tela vai fechar.
    isSaving.current = isSuccess;
    if (isSuccess) {
      setIsSaved(true);
    }
  };

  const clearMessages = () => {
    setOfflineError(null);
    clearError();
  };

  return {
    save,
    clearMessages,
    isRunning,
    isSaved,
    error: offlineError ?? error,
  };
}
