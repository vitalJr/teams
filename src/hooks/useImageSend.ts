import { useRef, useState } from 'react';
import { Linking } from 'react-native';
import type { ActionSheetItem } from '../components/ui';
import { showAlert } from '../lib/blocking-overlays';
import { sendImage } from '../modules/chat/chat.service';
import {
  createImageSendFlow,
  type ImageSendNotice,
  type ImageSendView,
} from '../modules/chat/image-send-flow';
import { prepareChatImage } from '../modules/chat/image-preparation';
import {
  CHAT_PICKER_OPTIONS,
  PHOTO_PERMISSION_MESSAGES,
  pickImage,
  PICKER_UNAVAILABLE_MESSAGE,
} from '../modules/profile/photo-picker';

/** O campo do chat, de onde sai e para onde volta a legenda (BR-ATT-012). */
type ChatField = {
  take: () => string;
  restore: (text: string) => void;
};

/** Permissão negada → explicação + "Abrir ajustes"; seletor que não abriu → erro genérico. */
function showNotice(notice: ImageSendNotice) {
  if (notice.kind === 'unavailable') {
    showAlert(PICKER_UNAVAILABLE_MESSAGE);
    return;
  }
  showAlert(PHOTO_PERMISSION_MESSAGES[notice.source], undefined, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Abrir ajustes',
      onPress: () => {
        Linking.openSettings().catch(error => console.error(error));
      },
    },
  ]);
}

/** `Alert` sobre a prévia; resolve quando ele fecha (OK ou toque fora). */
const alertRefused = (message: string) =>
  new Promise<void>(resolve => {
    showAlert(
      message,
      undefined,
      [{ text: 'OK', onPress: () => resolve() }],
      {
        cancelable: true,
        onDismiss: () => resolve(),
      },
    );
  });

/**
 * Anexar imagem no chat (FR-ATT-001, screens.md §17.10): o menu "Câmera" /
 * "Galeria", a prévia com legenda e o envio para a fila.
 */
export function useImageSend(partnerUid: string, field: ChatField) {
  const [view, setView] = useState<ImageSendView>({
    preview: null,
    isSending: false,
  });
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // Envia sempre para o contato atual da tela, mesmo que a rota mude.
  const partnerUidRef = useRef(partnerUid);
  partnerUidRef.current = partnerUid;
  // As funções do campo são estáveis (useComposerDraft).
  const [flow] = useState(() =>
    createImageSendFlow({
      pick: source => pickImage(source, CHAT_PICKER_OPTIONS),
      prepare: prepareChatImage,
      send: (image, caption) =>
        sendImage(partnerUidRef.current, image, caption),
      takeFieldText: field.take,
      giveBackToField: field.restore,
      notify: showNotice,
      alertRefused,
      onChange: setView,
    }),
  );

  const choose = (source: 'camera' | 'library') => {
    flow.choose(source).catch(error => console.error(error));
  };
  const sheetItems: ActionSheetItem[] = [
    {
      label: 'Câmera',
      icon: 'camera-outline',
      onPress: () => choose('camera'),
    },
    {
      label: 'Galeria',
      icon: 'images-outline',
      onPress: () => choose('library'),
    },
  ];

  return {
    sheet: {
      isVisible: isSheetOpen,
      items: sheetItems,
      onClose: () => setIsSheetOpen(false),
    },
    openSheet: () => setIsSheetOpen(true),
    preview: view.preview,
    isSending: view.isSending,
    setCaption: flow.setCaption,
    cancel: flow.cancel,
    send: () => {
      flow.send().catch(error => console.error(error));
    },
  };
}
