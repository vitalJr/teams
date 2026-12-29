import { StackActions, useNavigation } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { canDeletePost, DELETE_POST_LABEL, type Post } from '../lib/posts';
import { useCurrentUser } from './useAuth';
import { useDeletePost } from './useDeletePost';

/**
 * Ações de um `PostCard` nas listas (Novidades e perfil): o "…" da minha
 * postagem com "Apagar postagem" (só o autor, FR-SOC-009), abrir a foto
 * completa, abrir a Postagem com os comentários (SOC-06) e abrir o perfil do autor.
 */
export function usePostActions(onDeleted: (postId: string) => void) {
  const navigation = useNavigation();
  const { uid } = useCurrentUser();
  const requestDelete = useDeletePost(onDeleted);
  const [menuPost, setMenuPost] = useState<Post | null>(null);

  const menuFor = useCallback(
    (post: Post) =>
      canDeletePost(post, uid) ? () => setMenuPost(post) : undefined,
    [uid],
  );

  const openPhoto = useCallback(
    (post: Post, authorName: string) =>
      navigation.navigate('PostPhotoViewer', {
        authorUid: post.authorUid,
        postId: post.id,
        authorName,
        text: post.text ?? '',
        createdAt: post.createdAt,
      }),
    [navigation],
  );

  // `push`: cada Postagem abre por cima, mesmo vinda de outra.
  const openPost = useCallback(
    (post: Post, focusComposer: boolean) =>
      navigation.dispatch(
        StackActions.push('Post', {
          authorUid: post.authorUid,
          postId: post.id,
          ...(focusComposer ? { focusComposer } : {}),
        }),
      ),
    [navigation],
  );

  // `push`: o perfil de outra pessoa abre por cima mesmo vindo de um perfil.
  const openAuthor = useCallback(
    (authorUid: string, name: string) =>
      authorUid === uid
        ? navigation.navigate('MyProfile')
        : navigation.dispatch(
            StackActions.push('ContactProfile', { contactId: authorUid, name }),
          ),
    [navigation, uid],
  );

  const sheetItems = useMemo<ActionSheetItem[]>(
    () =>
      menuPost === null
        ? []
        : [
            {
              label: DELETE_POST_LABEL,
              icon: 'trash-outline',
              isDestructive: true,
              onPress: () => requestDelete(menuPost),
            },
          ],
    [menuPost, requestDelete],
  );

  return {
    menuFor,
    openPhoto,
    openPost,
    openAuthor,
    sheet: {
      isVisible: menuPost !== null,
      items: sheetItems,
      onClose: () => setMenuPost(null),
    },
  };
}
