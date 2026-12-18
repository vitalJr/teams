import { useNavigation } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { createImagePressTracker } from '../lib/image-message';
import type { SessionImage } from '../lib/session-images';
import { downloadImage } from '../modules/chat/chat.service';
import { useIsConnected } from './useConnection';

/** O que o visualizador mostra de uma mensagem de imagem. */
export type ChatImage = {
  id: string;
  caption: string;
  isMine: boolean;
  /** Nome do outro participante. */
  authorName: string;
  createdAt: number;
};

/**
 * Toque numa imagem do chat (screens.md §17.3): baixa a imagem completa, se
 * preciso, e abre o visualizador. Depois de um download, só abre se esta foi a
 * última imagem tocada e o chat ainda está na tela.
 */
export function useChatImages(chatId: string) {
  const navigation = useNavigation();
  const isConnected = useIsConnected();
  const [tracker] = useState(createImagePressTracker);

  const openViewer = useCallback(
    (image: ChatImage) =>
      navigation.navigate('ImageViewer', {
        chatId,
        messageId: image.id,
        caption: image.caption,
        isMine: image.isMine,
        authorName: image.authorName,
        createdAt: image.createdAt,
      }),
    [navigation, chatId],
  );

  const downloadAndOpen = useCallback(
    async (image: ChatImage) => {
      const isLoaded = await downloadImage(chatId, image.id, isConnected);
      if (
        tracker.shouldOpenAfterDownload(
          image.id,
          isLoaded,
          navigation.isFocused(),
        )
      ) {
        openViewer(image);
      }
    },
    [chatId, isConnected, navigation, openViewer, tracker],
  );

  return useCallback(
    (image: ChatImage, status: SessionImage['status'] | undefined) => {
      const action = tracker.press(image.id, status);
      if (action === 'open') {
        openViewer(image);
      } else if (action === 'download') {
        downloadAndOpen(image).catch(error => console.error(error));
      }
    },
    [downloadAndOpen, openViewer, tracker],
  );
}
