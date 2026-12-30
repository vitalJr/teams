import React, { type ReactElement, type Ref } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import type { PostLikeState } from '../../hooks/usePostLikes';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { formatSocialDate } from '../../lib/dates';
import type { Post } from '../../lib/posts';
import { social } from '../socialTokens';
import { sizes, spacing, type ColorTokens } from '../theme';
import { InlineMessage } from '../ui';
import { PostCard } from './PostCard';
import { PostLikesFooter } from './PostLikesFooter';
import { RETRY_LABEL } from './SectionCard';

/** Como o autor aparece no cartão: nome, foto e se o nome abre o perfil. */
export type PostAuthor = { name: string; photo?: string; canOpen: boolean };

type PostListProps = {
  posts: readonly Post[];
  listRef?: Ref<FlatList<Post>>;
  header?: ReactElement;
  empty?: ReactElement;
  now: number;
  authorOf: (post: Post) => PostAuthor;
  menuFor: (post: Post, authorName: string) => (() => void) | undefined;
  /** "Denunciar" no leitor de tela; `undefined` = postagem minha (SOC-09). */
  reportFor?: (post: Post, authorName: string) => (() => void) | undefined;
  onOpenPhoto: (post: Post, authorName: string) => void;
  onPressAuthor: (post: Post, authorName: string) => void;
  /** Curtidas do cartão (rodapé, STEP-SOC-05). */
  likeFor: (post: Post) => PostLikeState;
  /** Abre a Postagem (SOC-06); `focusComposer`: veio de "Comentar". */
  onOpenPost: (post: Post, focusComposer: boolean) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  onLoadMore: () => void;
};

/**
 * Lista de `PostCard` (Novidades e seção Postagens do perfil, design social
 * SOC-04): 20 por página e as próximas ao chegar no fim.
 */
export function PostList({
  posts,
  listRef,
  header,
  empty,
  now,
  authorOf,
  menuFor,
  reportFor,
  onOpenPhoto,
  onPressAuthor,
  likeFor,
  onOpenPost,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: PostListProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <FlatList
      ref={listRef}
      data={posts}
      keyExtractor={post => post.id}
      style={styles.list}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !isLoadingMore && loadMoreError === null) {
          onLoadMore();
        }
      }}
      renderItem={({ item: post }) => {
        const author = authorOf(post);
        return (
          <PostCard
            post={post}
            authorName={author.name}
            authorPhoto={author.photo}
            dateText={formatSocialDate(post.createdAt, now)}
            onPressAuthor={
              author.canOpen ? () => onPressAuthor(post, author.name) : undefined
            }
            onOpenMenu={menuFor(post, author.name)}
            onReport={reportFor?.(post, author.name)}
            onOpenPhoto={() => onOpenPhoto(post, author.name)}
            footer={
              <PostLikesFooter
                {...likeFor(post)}
                comments={{
                  count: post.commentCount,
                  onComment: () => onOpenPost(post, true),
                  onOpenComments: () => onOpenPost(post, false),
                }}
              />
            }
          />
        );
      }}
      ListFooterComponent={
        isLoadingMore ? (
          <ActivityIndicator style={styles.footer} color={colors.primary} />
        ) : loadMoreError !== null ? (
          <View style={styles.footer}>
            <InlineMessage
              tone="error"
              message={loadMoreError}
              action={{ label: RETRY_LABEL, onPress: onLoadMore }}
            />
          </View>
        ) : undefined
      }
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    list: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada, como o perfil (screens.md §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      gap: social.card.gap,
      paddingBottom: spacing.lg,
    },
    footer: {
      marginHorizontal: social.card.marginHorizontal,
      paddingVertical: spacing.md,
    },
  });
