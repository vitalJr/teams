import React, { useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View, type FlatList } from 'react-native';
import { FeedPromptCard } from '../../components/social/FeedPromptCard';
import { NewItemsPill } from '../../components/social/NewItemsPill';
import { PostList } from '../../components/social/PostList';
import { PostListSkeleton } from '../../components/social/PostListSkeleton';
import { social } from '../../components/socialTokens';
import type { ColorTokens } from '../../components/theme';
import { ActionSheet, EmptyState, ErrorState } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useBecameTrueWhileOpen } from '../../hooks/useBecameTrueWhileOpen';
import { useFeed } from '../../hooks/useFeed';
import { useKnownPostCounters } from '../../hooks/useKnownPostCounters';
import { useNow } from '../../hooks/useNow';
import { usePostActions } from '../../hooks/usePostActions';
import { usePostAuthors } from '../../hooks/usePostAuthors';
import { usePostLikes } from '../../hooks/usePostLikes';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  FEED_EMPTY_TEXT,
  FEED_EMPTY_TITLE,
  FEED_ERROR_CONVERSATIONS_HINT,
  FEED_ERROR_TITLE,
  NEW_POST_TITLE,
  NEW_POSTS_LABEL,
  type Post,
} from '../../lib/posts';
import type { HomeTabScreenProps } from '../../navigation/types';

/**
 * Aba Novidades (FR-SOC-008, FR-SOC-016, design social SOC-04): "O que há de
 * novo?", as postagens minhas e dos contatos, mais nova primeiro, e o aviso
 * "Novas postagens" (a lista só muda ao tocar).
 */
export function FeedTab({ navigation }: HomeTabScreenProps<'Feed'>) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const { view, loadMore, showNewPosts, removeLocally } = useFeed();
  const actions = usePostActions(removeLocally);
  const likeFor = usePostLikes(removeLocally);
  const posts = useKnownPostCounters(
    useMemo(() => (view.status === 'ready' ? view.items.map(item => item.post) : []), [view]),
  );
  const authorOf = usePostAuthors(useMemo(() => [...posts, { authorUid: uid }], [posts, uid]));
  const me = authorOf({ authorUid: uid });
  const now = useNow();
  const listRef = useRef<FlatList<Post>>(null);
  const hasNewPostsWhileOpen = useBecameTrueWhileOpen(
    view.status === 'ready' ? view.newPostsCount > 0 : undefined,
  );
  // A pílula entra sem foco: anuncia uma vez a cada vez que aparece (§10).
  useEffect(() => {
    if (hasNewPostsWhileOpen) {
      AccessibilityInfo.announceForAccessibility(NEW_POSTS_LABEL);
    }
  }, [hasNewPostsWhileOpen]);
  const openNewPost = (source?: 'library') =>
    navigation.navigate('NewPost', source === undefined ? undefined : { source });

  if (view.status === 'loading') {
    return <PostListSkeleton />;
  }
  if (view.status === 'error') {
    return (
      <ErrorState
        title={FEED_ERROR_TITLE}
        message={`${view.message} ${FEED_ERROR_CONVERSATIONS_HINT}`}
        onRetry={view.retry}
      />
    );
  }
  if (posts.length === 0 && view.newPostsCount === 0) {
    return (
      <EmptyState
        icon="newspaper-outline"
        title={FEED_EMPTY_TITLE}
        description={FEED_EMPTY_TEXT}
        action={{ title: NEW_POST_TITLE, icon: 'create-outline', onPress: () => openNewPost() }}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <PostList
        listRef={listRef}
        posts={posts}
        header={
          <View style={styles.header}>
            <FeedPromptCard
              uid={uid}
              name={me.name}
              photo={me.photo}
              onOpen={() => openNewPost()}
              onOpenWithPhoto={() => openNewPost('library')}
            />
          </View>
        }
        now={now}
        authorOf={authorOf}
        menuFor={actions.menuFor}
        reportFor={actions.reportFor}
        onOpenPhoto={actions.openPhoto}
        onPressAuthor={(post, name) => actions.openAuthor(post.authorUid, name)}
        likeFor={likeFor}
        onOpenPost={actions.openPost}
        hasMore={view.hasMore}
        isLoadingMore={view.isLoadingMore}
        loadMoreError={view.loadMoreError}
        onLoadMore={() => {
          loadMore().catch(error => console.error(error));
        }}
      />
      {view.newPostsCount > 0 && (
        <View style={styles.pill} pointerEvents="box-none">
          <NewItemsPill
            label={NEW_POSTS_LABEL}
            onPress={() => {
              listRef.current?.scrollToOffset({ offset: 0, animated: false });
              showNewPosts().catch(error => console.error(error));
            }}
          />
        </View>
      )}
      <ActionSheet {...actions.sheet} />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { paddingTop: social.card.gap },
    pill: {
      position: 'absolute',
      top: social.card.gap,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
  });
