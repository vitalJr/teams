import { StackActions, useNavigation } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { canDeletePost, DELETE_POST_LABEL, type Post } from '../lib/posts';
import { canReport, postReportTarget } from '../lib/reports';
import { useCurrentUser } from './useAuth';
import { useDeletePost } from './useDeletePost';
import { useReportItem } from './useReportItem';

/**
 * Ações de um `PostCard` nas listas (Novidades e perfil): o "…" com "Apagar
 * postagem" na minha (só o autor, FR-SOC-009) ou "Denunciar" na de outra
 * pessoa (FR-SOC-015), abrir a foto
 * completa, abrir a Postagem com os comentários (SOC-06) e abrir o perfil do autor.
 */
export function usePostActions(onDeleted: (postId: string) => void) {
  const navigation = useNavigation();
  const { uid } = useCurrentUser();
  const requestDelete = useDeletePost(onDeleted);
  const reportItem = useReportItem();
  const [menu, setMenu] = useState<{ post: Post; authorName: string } | null>(null);

  // Toda postagem tem "…": a minha para apagar, a de outra pessoa para denunciar.
  const menuFor = useCallback(
    (post: Post, authorName: string) => () => setMenu({ post, authorName }),
    [],
  );

  // "Denunciar" direto no leitor de tela, só na postagem de outra pessoa.
  const reportFor = useCallback(
    (post: Post, authorName: string) =>
      canReport(post.authorUid, uid)
        ? reportItem(postReportTarget(post, authorName)).onPress
        : undefined,
    [uid, reportItem],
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

  const sheetItems = useMemo<ActionSheetItem[]>(() => {
    if (menu === null) {
      return [];
    }
    const items: ActionSheetItem[] = [];
    if (canDeletePost(menu.post, uid)) {
      items.push({
        label: DELETE_POST_LABEL,
        icon: 'trash-outline',
        isDestructive: true,
        onPress: () => requestDelete(menu.post),
      });
    }
    if (canReport(menu.post.authorUid, uid)) {
      items.push(reportItem(postReportTarget(menu.post, menu.authorName)));
    }
    return items;
  }, [menu, uid, requestDelete, reportItem]);

  return {
    menuFor,
    reportFor,
    openPhoto,
    openPost,
    openAuthor,
    sheet: {
      isVisible: menu !== null,
      items: sheetItems,
      onClose: () => setMenu(null),
    },
  };
}
