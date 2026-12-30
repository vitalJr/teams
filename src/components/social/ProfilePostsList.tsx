import { useNavigation } from '@react-navigation/native';
import React, { useCallback, type ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useKnownPostCounters } from '../../hooks/useKnownPostCounters';
import { useNow } from '../../hooks/useNow';
import { usePostActions } from '../../hooks/usePostActions';
import { usePostLikes } from '../../hooks/usePostLikes';
import { useProfilePosts } from '../../hooks/useProfilePosts';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  NEW_POST_TITLE,
  NO_POSTS_TEXT,
  POSTS_SECTION_TITLE,
  type Post,
} from '../../lib/posts';
import { social } from '../socialTokens';
import { spacing, typography, type ColorTokens } from '../theme';
import { ActionSheet, Button, InlineMessage } from '../ui';
import { PostList } from './PostList';
import { RETRY_LABEL, SectionCard } from './SectionCard';

const NO_POSTS: readonly Post[] = [];

type ProfilePostsListProps = {
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  isOwn: boolean;
  /** Topo do perfil (retrato e cartões): o cabeçalho da lista. */
  header: ReactElement;
};

/**
 * O perfil como uma lista (design social §11): o topo e os cartões no
 * cabeçalho e a seção "Postagens" no fim, paginada (A35, FR-SOC-007).
 */
export function ProfilePostsList({
  authorUid,
  authorName,
  authorPhoto,
  isOwn,
  header,
}: ProfilePostsListProps) {
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const { view, loadMore, removeLocally } = useProfilePosts(authorUid);
  const actions = usePostActions(removeLocally);
  const likeFor = usePostLikes(removeLocally);
  const now = useNow();
  const authorOf = useCallback(
    () => ({ name: authorName, photo: authorPhoto, canOpen: false }),
    [authorName, authorPhoto],
  );
  // Negado: o perfil inteiro troca de estado pelas outras escutas.
  const posts = useKnownPostCounters(view.status === 'ready' ? view.posts : NO_POSTS);

  const sectionTitle = (
    <View>
      {header}
      {view.status !== 'denied' && (
        <View style={styles.section}>
          <SectionCard icon="newspaper-outline" title={POSTS_SECTION_TITLE}>
            {view.status === 'error' && (
              <InlineMessage
                tone="error"
                message={view.message}
                action={{ label: RETRY_LABEL, onPress: view.retry }}
              />
            )}
            {view.status === 'ready' && posts.length === 0 && (
              <>
                <Text style={styles.empty}>{NO_POSTS_TEXT}</Text>
                {isOwn && (
                  <Button
                    title={NEW_POST_TITLE}
                    icon="create-outline"
                    variant="outline"
                    size="sm"
                    onPress={() => navigation.navigate('NewPost')}
                  />
                )}
              </>
            )}
          </SectionCard>
        </View>
      )}
    </View>
  );

  return (
    <>
      <PostList
        posts={posts}
        header={sectionTitle}
        now={now}
        authorOf={authorOf}
        menuFor={actions.menuFor}
        reportFor={actions.reportFor}
        onOpenPhoto={actions.openPhoto}
        onPressAuthor={() => undefined}
        likeFor={likeFor}
        onOpenPost={actions.openPost}
        hasMore={view.status === 'ready' && view.hasMore}
        isLoadingMore={view.status === 'ready' && view.isLoadingMore}
        loadMoreError={view.status === 'ready' ? view.loadMoreError : null}
        onLoadMore={() => {
          loadMore().catch(error => console.error(error));
        }}
      />
      <ActionSheet {...actions.sheet} />
    </>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    section: { marginTop: social.card.gap },
    empty: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      paddingBottom: spacing.xs,
    },
  });
