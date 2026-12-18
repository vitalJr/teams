import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { AppError } from '../lib/errors';
import {
  isPhotoPermissionGranted,
  pickImage,
  prepareProfilePhoto,
  type PhotoSource,
} from '../modules/profile/photo-picker';
import {
  photoChangeAfterRemove,
  type PhotoChange,
} from '../modules/profile/profile-save';
import { PHOTO_UNUSABLE_MESSAGE } from '../modules/profile/profile.schema';
import { useIsAppActive } from './useIsAppActive';

/**
 * Aviso abaixo do avatar (§13.11.2–3): erro (imagem inutilizável, câmera ou
 * galeria que não abriu) ou permissão negada.
 */
export type PhotoNotice =
  | { kind: 'error'; message: string }
  | { kind: 'permission'; source: PhotoSource; message: string };

// Sem texto próprio no design (screens.md §13.11): o erro genérico do app.
const PICKER_UNAVAILABLE_MESSAGE =
  'Ocorreu um erro inesperado. Tente novamente.';

const PERMISSION_MESSAGES: Record<PhotoSource, string> = {
  camera: 'Permita o acesso à câmera para tirar uma foto.',
  library: 'Permita o acesso às fotos para escolher uma imagem.',
};

/**
 * Foto pendente de Editar perfil (screens.md §13.11): escolher, preparar e
 * remover. Nada é gravado aqui; o "Salvar" grava a foto pendente.
 */
export function useProfilePhotoChoice(savedPhoto: string | undefined) {
  const [pending, setPending] = useState<PhotoChange | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [notice, setNotice] = useState<PhotoNotice | null>(null);
  const isMounted = useRef(true);
  const isAppActive = useIsAppActive();

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Ao voltar para o app com a permissão dada nos ajustes, o aviso some.
  const permissionSource = notice?.kind === 'permission' ? notice.source : null;
  useEffect(() => {
    if (!isAppActive || permissionSource === null) {
      return;
    }
    isPhotoPermissionGranted(permissionSource)
      .then(isGranted => {
        if (isGranted && isMounted.current) {
          setNotice(null);
        }
      })
      .catch(error => console.error(error));
  }, [isAppActive, permissionSource]);

  const choose = useCallback(async (source: PhotoSource) => {
    setNotice(null);
    try {
      const picked = await pickImage(source);
      if (picked.status === 'permission-denied') {
        setNotice({
          kind: 'permission',
          source,
          message: PERMISSION_MESSAGES[source],
        });
        return;
      }
      if (picked.status === 'cancelled') {
        return;
      }
      if (picked.status === 'unavailable') {
        setNotice({ kind: 'error', message: PICKER_UNAVAILABLE_MESSAGE });
        return;
      }
      setIsPreparing(true);
      AccessibilityInfo.announceForAccessibility('Preparando foto…');
      const photo = await prepareProfilePhoto(picked.image);
      if (isMounted.current) {
        setPending({ kind: 'set', photo });
        AccessibilityInfo.announceForAccessibility(
          'Foto escolhida. Toque em Salvar para aplicar.',
        );
      }
    } catch (error) {
      // O preparo só falha com a mensagem dele; o resto é do seletor.
      const isUnusable = error instanceof AppError;
      if (!isUnusable) {
        console.error(error);
      }
      if (isMounted.current) {
        setNotice({
          kind: 'error',
          message: isUnusable
            ? PHOTO_UNUSABLE_MESSAGE
            : PICKER_UNAVAILABLE_MESSAGE,
        });
      }
    } finally {
      if (isMounted.current) {
        setIsPreparing(false);
      }
    }
  }, []);

  const remove = useCallback(() => {
    setNotice(null);
    setPending(photoChangeAfterRemove(savedPhoto));
    AccessibilityInfo.announceForAccessibility(
      'Foto removida. Toque em Salvar para aplicar.',
    );
  }, [savedPhoto]);

  /** A foto pendente foi gravada: deixa de ser alteração. */
  const markSaved = useCallback(() => setPending(null), []);

  return { pending, isPreparing, notice, choose, remove, markSaved };
}
