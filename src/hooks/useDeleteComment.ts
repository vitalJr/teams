import { useCallback } from 'react';
import {
  COMMENT_DELETED_MESSAGE,
  DELETE_COMMENT_MESSAGE,
  DELETE_COMMENT_TITLE,
  type Comment,
  type CommentedPost,
} from '../lib/comments';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { deleteCommentWithChecks } from '../modules/social/comment-flows';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/**
 * "Apagar comentário" (FR-SOC-012, W43) com a confirmação destrutiva do
 * design social (§4, vale também para o próprio comentário). A lista é ao
 * vivo: o comentário some sozinho.
 */
export function useDeleteComment(post: CommentedPost) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const { authorUid, id: postId } = post;

  const remove = useCallback(
    async (comment: Comment) => {
      const result = await deleteCommentWithChecks({
        isConnected,
        myUid: uid,
        post: { authorUid, id: postId },
        comment,
      });
      showSnackbar(
        result.status === 'done'
          ? { message: COMMENT_DELETED_MESSAGE }
          : {
              message: result.message,
              icon: result.message === OFFLINE_MESSAGE ? 'cloud-offline-outline' : undefined,
            },
      );
    },
    [isConnected, uid, authorUid, postId, showSnackbar],
  );

  return useCallback(
    (comment: Comment) =>
      confirmDestructive({
        title: DELETE_COMMENT_TITLE,
        message: DELETE_COMMENT_MESSAGE,
        confirmLabel: 'Apagar',
        onConfirm: () => {
          remove(comment).catch(error => console.error(error));
        },
      }),
    [remove],
  );
}
