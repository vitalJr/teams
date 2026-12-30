import { useCallback, useEffect } from 'react';
import type { Post } from '../lib/posts';
import { rememberPostCounters } from '../modules/social/known-post-counters';
import { subscribePost } from '../modules/social/posts.service';
import { useCurrentUser } from './useAuth';
import { useGuardedSubscription, type Guarded } from './useGuardedSubscription';
import type { SubscriptionResult } from './useSubscription';

/**
 * A postagem aberta, ao vivo (contadores, write-sets A34): `null` quando foi
 * apagada; `denied` quando o acesso acabou com a tela aberta (FR-SOC-002).
 * Os contadores vão para o registro que as listas leem ao voltar.
 * `isEnabled` falso não liga nada.
 */
export function usePost(
  authorUid: string,
  postId: string,
  isEnabled = true,
): SubscriptionResult<Guarded<Post | null>> {
  const { uid } = useCurrentUser();
  const live = useGuardedSubscription(
    useCallback(
      (onData: (post: Post | null) => void, onError: (error: Error) => void) =>
        subscribePost(authorUid, postId, onData, onError),
      [authorUid, postId],
    ),
    isEnabled,
  );
  const post =
    live.status === 'ready' && live.data.access === 'allowed' ? live.data.value : null;
  useEffect(() => {
    if (post !== null) {
      rememberPostCounters(uid, post);
    }
  }, [uid, post]);
  return live;
}
