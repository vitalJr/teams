import { useCallback, useState } from 'react';
import type { PickedImage } from '../modules/profile/photo-picker';
import { preparePostPhoto } from '../modules/social/post-photo-preparation';
import { publishPostWithChecks } from '../modules/social/post-publish-flow';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';

/**
 * "Publicar" da Nova postagem (FR-SOC-007). A falha fica em `errorMessage`
 * (InlineMessage acima dos botões, design social SOC-04); o texto e a foto
 * continuam na tela. Devolve `true` quando publicou, para a tela fechar.
 */
export function usePublishPost(photoCount: number) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const serverNow = useServerNow();
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const publish = useCallback(
    async (text: string, photo: PickedImage | null): Promise<boolean> => {
      setIsPublishing(true);
      setErrorMessage(null);
      const result = await publishPostWithChecks({
        isConnected,
        serverNow,
        authorUid: uid,
        text,
        photo,
        photoCount,
        preparePhoto: preparePostPhoto,
      });
      setIsPublishing(false);
      if (result.status === 'failed') {
        setErrorMessage(result.message);
        return false;
      }
      return true;
    },
    [isConnected, serverNow, uid, photoCount],
  );

  return { publish, isPublishing, errorMessage, setErrorMessage };
}
