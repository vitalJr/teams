import { useCallback, useState } from 'react';
import type { CommentedPost } from '../lib/comments';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { sendCommentWithChecks } from '../modules/social/comment-flows';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';
import { useSnackbar } from './useSnackbar';

/**
 * "Enviar" de um comentário (FR-SOC-011, W42). Erros vão para o Snackbar e o
 * texto fica no campo (design social SOC-06). Devolve `true` quando gravou,
 * para a tela limpar o campo.
 */
export function useSendComment(post: CommentedPost) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const serverNow = useServerNow();
  const showSnackbar = useSnackbar();
  const [isSending, setIsSending] = useState(false);
  const { authorUid, id: postId } = post;

  const send = useCallback(
    async (text: string): Promise<boolean> => {
      setIsSending(true);
      const result = await sendCommentWithChecks({
        isConnected,
        serverNow,
        authorUid: uid,
        post: { authorUid, id: postId },
        text,
      });
      setIsSending(false);
      if (result.status === 'failed') {
        showSnackbar({
          message: result.message,
          icon: result.message === OFFLINE_MESSAGE ? 'cloud-offline-outline' : undefined,
        });
        return false;
      }
      return true;
    },
    [isConnected, serverNow, uid, authorUid, postId, showSnackbar],
  );

  return { send, isSending };
}
