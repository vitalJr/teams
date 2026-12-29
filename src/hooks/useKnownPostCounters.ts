import { useMemo, useState, useSyncExternalStore } from 'react';
import { withKnownCounters, type SeenPageCounters } from '../lib/known-counters';
import type { Post } from '../lib/posts';
import {
  knownCountersVersion,
  knownPostCounters,
  subscribeKnownPostCounters,
} from '../modules/social/known-post-counters';
import { useCurrentUser } from './useAuth';

/**
 * As postagens de uma lista com os contadores que eu mudei na Postagem
 * (curtir, comentar, apagar comentário), sem escuta por item (A38).
 */
export function useKnownPostCounters(posts: readonly Post[]): readonly Post[] {
  const { uid } = useCurrentUser();
  const version = useSyncExternalStore(subscribeKnownPostCounters, knownCountersVersion);
  const [listMountVersion] = useState(knownCountersVersion);
  const [seenPages] = useState(() => new Map<string, SeenPageCounters>());
  return useMemo(
    () =>
      version === listMountVersion
        ? posts
        : posts.map(post =>
            withKnownCounters(
              post,
              knownPostCounters(uid, post.authorUid, post.id),
              listMountVersion,
              seenPages,
            ),
          ),
    [posts, uid, version, listMountVersion, seenPages],
  );
}
