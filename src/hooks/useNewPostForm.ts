import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  showPhotoPickerNotice,
  type PhotoPickerNotice,
} from '../lib/photo-picker-alert';
import {
  canPublishPost,
  hasReachedPhotoLimit,
  normalizedPostText,
  PHOTO_LIMIT_MESSAGE,
} from '../lib/posts';
import {
  CHAT_PICKER_OPTIONS,
  pickImage,
  type PhotoSource,
  type PickedImage,
} from '../modules/profile/photo-picker';
import { usePhotoCount } from './usePhotoCount';
import { usePublishPost } from './usePublishPost';

type NewPostFormOptions = {
  /** Abre a galeria ao entrar ("O que há de novo?" → ícone de imagem). */
  opensLibrary: boolean;
  /** Seletor injetável nos testes; padrão: o do ATT, sem recorte. */
  pick?: typeof pickImage;
  notifyPicker?: (notice: PhotoPickerNotice) => void;
};

/**
 * Nova postagem (FR-SOC-007, design social SOC-04): texto, uma foto e o
 * "Publicar". Com 50 fotos (BR-SOC-005), Galeria/Câmera só avisam; publicar
 * só texto continua possível. A foto é comprimida ao publicar.
 */
export function useNewPostForm({
  opensLibrary,
  pick = source => pickImage(source, CHAT_PICKER_OPTIONS),
  notifyPicker = showPhotoPickerNotice,
}: NewPostFormOptions) {
  const photoCount = usePhotoCount();
  const publishing = usePublishPost(photoCount ?? 0);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PickedImage | null>(null);
  const [isLimitShown, setIsLimitShown] = useState(false);
  const isMounted = useRef(true);
  const pickRef = useRef(pick);
  pickRef.current = pick;
  const notifyRef = useRef(notifyPicker);
  notifyRef.current = notifyPicker;
  const { setErrorMessage, publish: publishPost } = publishing;

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const choosePhoto = useCallback(
    async (source: PhotoSource) => {
      setErrorMessage(null);
      if (photoCount !== null && hasReachedPhotoLimit(photoCount)) {
        setIsLimitShown(true);
        AccessibilityInfo.announceForAccessibility(PHOTO_LIMIT_MESSAGE);
        return;
      }
      setIsLimitShown(false);
      const outcome = await pickRef.current(source);
      if (!isMounted.current) return;
      if (outcome.status === 'picked') {
        setPhoto(outcome.image);
      } else if (outcome.status === 'permission-denied') {
        notifyRef.current({ kind: 'permission', source });
      } else if (outcome.status === 'unavailable') {
        notifyRef.current({ kind: 'unavailable' });
      }
    },
    [photoCount, setErrorMessage],
  );

  // Só na abertura: depois, a galeria abre pelos botões.
  const opensLibraryRef = useRef(opensLibrary);
  useEffect(() => {
    if (opensLibraryRef.current) {
      opensLibraryRef.current = false;
      choosePhoto('library').catch(error => console.error(error));
    }
  }, [choosePhoto]);

  const removePhoto = useCallback(() => {
    setPhoto(null);
    setErrorMessage(null);
  }, [setErrorMessage]);

  // Estável entre renderizações: a tela o põe no cabeçalho (setOptions).
  const publish = useCallback(
    () => publishPost(normalizedPostText(text), photo),
    [publishPost, text, photo],
  );

  return {
    text,
    setText,
    photo,
    choosePhoto: (source: PhotoSource) => {
      choosePhoto(source).catch(error => console.error(error));
    },
    removePhoto,
    publish,
    isPublishing: publishing.isPublishing,
    canPublish: canPublishPost(text, photo !== null) && !publishing.isPublishing,
    hasContent: text.trim() !== '' || photo !== null,
    /** Aviso do limite (warning) ou falha ao publicar (error); um de cada vez. */
    message:
      publishing.errorMessage !== null
        ? { tone: 'error' as const, text: publishing.errorMessage }
        : isLimitShown
          ? { tone: 'warning' as const, text: PHOTO_LIMIT_MESSAGE }
          : null,
  };
}
