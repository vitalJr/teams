import { useCallback } from 'react';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  DELETE_POST_MESSAGE,
  DELETE_POST_TITLE,
  POST_DELETE_FAILED_MESSAGE,
  POST_DELETED_MESSAGE,
  type Post,
} from '../lib/posts';
import { forgetPostImages } from '../modules/social/post-images';
import {
  deletePost,
  readFanOutReaders,
} from '../modules/social/posts.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/**
 * "Apagar postagem" (FR-SOC-009, W39), só para o autor, com a confirmação
 * destrutiva do design social. Sem conexão, avisa e não grava. `onDeleted`
 * tira a postagem da lista na hora.
 */
export function useDeletePost(onDeleted: (postId: string) => void) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();

  const remove = useCallback(
    async (post: Post) => {
      if (!isConnected) {
        showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
        return;
      }
      try {
        await deletePost({
          authorUid: uid,
          post,
          readerUids: await readFanOutReaders(uid),
        });
      } catch {
        showSnackbar({ message: POST_DELETE_FAILED_MESSAGE });
        return;
      }
      forgetPostImages(uid, post.id);
      onDeleted(post.id);
      showSnackbar({ message: POST_DELETED_MESSAGE });
    },
    [isConnected, showSnackbar, uid, onDeleted],
  );

  return useCallback(
    (post: Post) =>
      confirmDestructive({
        title: DELETE_POST_TITLE,
        message: DELETE_POST_MESSAGE,
        confirmLabel: 'Apagar',
        onConfirm: () => {
          remove(post).catch(error => console.error(error));
        },
      }),
    [remove],
  );
}
