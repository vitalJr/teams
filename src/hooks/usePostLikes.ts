import { useNavigation } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  CONTENT_GONE_MESSAGE,
  displayedLike,
  isOverrideOutdated,
  likeFailedMessage,
  type LikeOverride,
} from '../lib/likes';
import type { Post } from '../lib/posts';
import {
  createLikeSync,
  writeLikeChange,
  type LikeSync,
} from '../modules/social/like-toggle-flow';
import {
  likePost,
  readLikeState,
  removeMyLikeEntry,
  subscribeMyLikes,
  unlikePost,
} from '../modules/social/likes.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useMyProfile } from './useMyProfile';
import { useSnackbar } from './useSnackbar';
import { useSubscription, type Subscribe } from './useSubscription';

/** O que o rodapé de curtidas de um `PostCard` mostra e faz. */
export type PostLikeState = {
  isLiked: boolean;
  count: number;
  onToggle: () => void;
  onOpenLikes: () => void;
};

const NO_LIKES: ReadonlySet<string> = new Set();

/**
 * Curtidas dos cartões de uma lista (FR-SOC-010, W40/W41, A38): "eu curti?"
 * pela escuta de `socialOut/me/likes`, toque otimista que segue o último
 * toque e uma gravação por vez por postagem. Sem conexão, avisa e não muda.
 * `onGone` tira da lista a postagem que foi apagada.
 */
export function usePostLikes(onGone: (postId: string) => void) {
  const navigation = useNavigation();
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const myProfile = useMyProfile();
  const myName = myProfile.status === 'ready' ? myProfile.data.name : '';
  const myLikes = useSubscription(
    useCallback<Subscribe<ReadonlySet<string>>>(
      (onData, onError) => subscribeMyLikes(uid, onData, onError),
      [uid],
    ),
  );
  const likedPostIds = myLikes.status === 'ready' ? myLikes.data : NO_LIKES;
  const [overrides, setOverrides] = useState<ReadonlyMap<string, LikeOverride>>(
    new Map(),
  );
  const syncs = useRef(new Map<string, LikeSync>());

  const setOverrideLiked = useCallback((postId: string, isLiked: boolean) => {
    setOverrides(current => {
      const override = current.get(postId);
      return override === undefined
        ? current
        : new Map(current).set(postId, { ...override, isLiked });
    });
  }, []);

  const currentOverride = useCallback(
    (post: Post) => {
      const override = overrides.get(post.id);
      const isStale =
        override !== undefined &&
        !syncs.current.has(post.id) &&
        isOverrideOutdated(override, post.likeCount);
      return isStale ? undefined : override;
    },
    [overrides],
  );

  const startSync = useCallback(
    (post: Post, shown: { isLiked: boolean; count: number }) => {
      const sync = createLikeSync({
        confirmedIsLiked: shown.isLiked,
        writeChange: isLiked =>
          writeLikeChange({
            isLiked,
            write: target =>
              target
                ? likePost({
                    likerUid: uid,
                    likerName: myName,
                    postAuthorUid: post.authorUid,
                    postId: post.id,
                  })
                : unlikePost({
                    likerUid: uid,
                    postAuthorUid: post.authorUid,
                    postId: post.id,
                  }),
            readState: () => readLikeState(uid, post.authorUid, post.id),
          }),
        onChange: isLiked => setOverrideLiked(post.id, isLiked),
        onFailure: wasLiking =>
          showSnackbar({ message: likeFailedMessage(wasLiking) }),
        onGone: () => {
          syncs.current.delete(post.id);
          showSnackbar({ message: CONTENT_GONE_MESSAGE });
          removeMyLikeEntry(uid, post.id).catch(error => console.error(error));
          onGone(post.id);
        },
        onIdle: () => {
          syncs.current.delete(post.id);
          // Nova renderização: a postagem ao vivo pode já trazer o resultado.
          setOverrides(current => new Map(current));
        },
      });
      syncs.current.set(post.id, sync);
      setOverrides(current =>
        new Map(current).set(post.id, {
          isLiked: shown.isLiked,
          baseCount: shown.count,
          baseIsLiked: shown.isLiked,
          postLikeCount: post.likeCount,
        }),
      );
      return sync;
    },
    [uid, myName, setOverrideLiked, showSnackbar, onGone],
  );

  return useCallback(
    (post: Post): PostLikeState => {
      const shown = displayedLike({
        postLikeCount: post.likeCount,
        isLikedByListener: likedPostIds.has(post.id),
        override: currentOverride(post),
      });
      return {
        ...shown,
        onToggle: () => {
          if (!isConnected) {
            showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
            return;
          }
          const sync = syncs.current.get(post.id) ?? startSync(post, shown);
          sync.toggle();
        },
        onOpenLikes: () =>
          navigation.navigate('PostLikes', {
            authorUid: post.authorUid,
            postId: post.id,
          }),
      };
    },
    [likedPostIds, currentOverride, isConnected, showSnackbar, startSync, navigation],
  );
}
