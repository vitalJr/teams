import { useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import {
  saveResultMessage,
  stillPending,
  type SentChanges,
} from '../modules/profile/profile-save';
import { saveProfileChanges } from '../modules/profile/profile.service';
import { useIsConnected } from './useConnection';
import { useMyActiveGroupIds } from './useMyActiveGroupIds';

/**
 * "Salvar" de Editar perfil (FR-PRF-001, FR-PRF-002): nome e foto pendentes em
 * gravações separadas, com uma única mensagem do resultado (§13.11.4).
 */
export function useSaveProfile() {
  const isConnected = useIsConnected();
  const activeGroupIds = useMyActiveGroupIds();
  const [isRunning, setIsRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  // Guarda síncrona: `isRunning` só muda no próximo render, e "concluído" no
  // teclado + toque no botão no mesmo quadro gravariam duas vezes.
  const isSaving = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Envia as partes pendentes e devolve o que continua pendente, ou `null`
   * quando nada foi enviado (toque repetido ou sem conexão).
   */
  const save = async (
    sent: SentChanges,
    isPublicProfileConfirmed: boolean,
  ): Promise<SentChanges | null> => {
    if (isSaving.current) {
      return null;
    }
    setMessage(null);
    // Offline o update() fica na fila: avisa sem gravar (BR-PRF-008).
    if (!isConnected) {
      setMessage(OFFLINE_MESSAGE);
      return null;
    }
    isSaving.current = true;
    setIsRunning(true);
    try {
      const result = await saveProfileChanges({
        ...sent,
        isPublicProfileConfirmed,
        activeGroupIds,
      });
      const resultMessage = saveResultMessage(result, sent.photo?.kind ?? null);
      // Tudo salvo: continua travado, a tela vai fechar.
      isSaving.current = resultMessage === null;
      if (isMounted.current) {
        setMessage(resultMessage);
        setIsDone(resultMessage === null);
      }
      return stillPending(sent, result);
    } catch (error) {
      isSaving.current = false;
      if (isMounted.current) {
        setMessage(toUserMessage(error));
      }
      return sent;
    } finally {
      if (isMounted.current) {
        setIsRunning(false);
      }
    }
  };

  return {
    save,
    isRunning,
    isDone,
    message,
    clearMessage: () => setMessage(null),
  };
}
