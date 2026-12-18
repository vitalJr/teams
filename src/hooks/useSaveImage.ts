import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import { motion } from '../components/theme';
import { imageSaveNotice, imageSaveReducer } from '../lib/image-save';
import {
  isSavePermissionGranted,
  saveImageToDevice,
} from '../modules/chat/image-save.service';
import { useIsAppActive } from './useIsAppActive';

/**
 * "Salvar no aparelho" do visualizador (FR-ATT-005): estado, aviso e ações.
 * Nada é salvo sem um toque: voltar dos ajustes com a permissão dada só tira
 * o aviso.
 */
export function useSaveImage(imageUri: string | undefined, messageId: string) {
  const [state, dispatch] = useReducer(imageSaveReducer, 'idle');
  const isSaving = useRef(false);
  const isAppActive = useIsAppActive();
  const notice = imageSaveNotice(state);

  const save = useCallback(async () => {
    if (imageUri === undefined || isSaving.current) {
      return;
    }
    isSaving.current = true;
    dispatch({ type: 'start' });
    const outcome = await saveImageToDevice(imageUri, messageId);
    isSaving.current = false;
    dispatch({ type: 'finish', outcome });
  }, [imageUri, messageId]);

  const dismiss = useCallback(() => dispatch({ type: 'dismiss' }), []);

  const message = notice?.message;
  useEffect(() => {
    if (message !== undefined) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  const isTimed = notice?.isTimed === true;
  useEffect(() => {
    if (!isTimed) {
      return undefined;
    }
    const timer = setTimeout(dismiss, motion.snackbarMs);
    return () => clearTimeout(timer);
  }, [isTimed, dismiss]);

  const isPermissionDenied = state === 'permission-denied';
  useEffect(() => {
    if (!isAppActive || !isPermissionDenied) {
      return;
    }
    isSavePermissionGranted()
      .then(isGranted => {
        if (isGranted) {
          dispatch({ type: 'permission-granted' });
        }
      })
      .catch(error => console.error(error));
  }, [isAppActive, isPermissionDenied]);

  return { isSaving: state === 'saving', notice, save, dismiss };
}
