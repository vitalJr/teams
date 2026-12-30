import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import type { AlbumPhoto } from '../lib/photos';

/**
 * Abre uma foto do álbum em tela cheia (A36), com o texto da postagem e
 * "Ver postagem" (design social SOC-07).
 */
export function useOpenAlbumPhoto(ownerName: string) {
  const navigation = useNavigation();
  return useCallback(
    (photo: AlbumPhoto) =>
      navigation.navigate('PostPhotoViewer', {
        authorUid: photo.authorUid,
        postId: photo.id,
        authorName: ownerName,
        createdAt: photo.createdAt,
        source: 'album',
      }),
    [navigation, ownerName],
  );
}
