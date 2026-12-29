import { useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  downloadPostPhoto,
  forgetBrokenPostPhoto,
  getPostPhoto,
  subscribePostPhotos,
} from '../modules/social/post-images';
import { useIsConnected } from './useConnection';

/**
 * A foto completa de uma postagem (A36): baixada ao abrir o visualizador e
 * guardada só na memória da sessão. `retry` baixa de novo; `markBroken` é
 * para a imagem que não pôde ser exibida.
 */
export function usePostPhoto(authorUid: string, postId: string) {
  const isConnected = useIsConnected();
  const photo = useSyncExternalStore(
    subscribePostPhotos,
    useCallback(() => getPostPhoto(authorUid, postId), [authorUid, postId]),
  );
  const download = useCallback(() => {
    downloadPostPhoto(authorUid, postId, isConnected).catch(error =>
      console.error(error),
    );
  }, [authorUid, postId, isConnected]);

  const isMissing = photo === undefined;
  useEffect(() => {
    if (isMissing) {
      download();
    }
  }, [isMissing, download]);

  return {
    status: photo?.status ?? 'loading',
    uri: photo?.status === 'loaded' ? photo.uri : undefined,
    retry: download,
    markBroken: useCallback(
      () => forgetBrokenPostPhoto(authorUid, postId),
      [authorUid, postId],
    ),
  };
}
