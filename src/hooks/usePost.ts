import { useCallback } from 'react';
import type { Post } from '../lib/posts';
import { subscribePost } from '../modules/social/posts.service';
import { useGuardedSubscription, type Guarded } from './useGuardedSubscription';
import type { SubscriptionResult } from './useSubscription';

/**
 * A postagem aberta, ao vivo (contadores, write-sets A34): `null` quando foi
 * apagada; `denied` quando o acesso acabou com a tela aberta (FR-SOC-002).
 */
export function usePost(
  authorUid: string,
  postId: string,
): SubscriptionResult<Guarded<Post | null>> {
  return useGuardedSubscription(
    useCallback(
      (onData: (post: Post | null) => void, onError: (error: Error) => void) =>
        subscribePost(authorUid, postId, onData, onError),
      [authorUid, postId],
    ),
  );
}
