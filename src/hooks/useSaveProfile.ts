import { useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE, toUserMessage } from '../lib/errors';
import {
  withRichProfileOutcome,
  type RichProfileDraft,
} from '../lib/rich-profile';
import {
  saveResultMessage,
  stillPending,
  type PartOutcome,
  type SentChanges,
} from '../modules/profile/profile-save';
import { saveProfileChanges } from '../modules/profile/profile.service';
import { saveMyRichProfile } from '../modules/social/social-profile.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useMyActiveGroupIds } from './useMyActiveGroupIds';

/**
 * "Salvar" de Editar perfil (FR-PRF-001, FR-PRF-002, FR-SOC-001): nome, foto
 * e perfil rico pendentes em gravações separadas, com uma única mensagem do
 * resultado (§13.11.4).
 */
export function useSaveProfile() {
  const { uid } = useCurrentUser();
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
      const [result, richProfile] = await Promise.all([
        saveProfileChanges({
          name: sent.name,
          photo: sent.photo,
          isPublicProfileConfirmed,
          activeGroupIds,
        }),
        sent.richProfile === undefined
          ? undefined
          : saveRichProfilePart(uid, sent.richProfile),
      ]);
      const resultMessage = withRichProfileOutcome(
        saveResultMessage(result, sent.photo?.kind ?? null),
        richProfile?.status === 'failed',
      );
      // Tudo salvo: continua travado, a tela vai fechar.
      isSaving.current = resultMessage === null;
      if (isMounted.current) {
        setMessage(resultMessage);
        setIsDone(resultMessage === null);
      }
      return stillPending(sent, { ...result, richProfile });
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

/** W32 como uma parte do "Salvar": negado ou 15 s sem resposta = falhou (§9). */
async function saveRichProfilePart(
  uid: string,
  draft: RichProfileDraft,
): Promise<PartOutcome> {
  try {
    await saveMyRichProfile(uid, draft);
    return { status: 'saved' };
  } catch (error) {
    return { status: 'failed', message: toUserMessage(error) };
  }
}
