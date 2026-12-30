import React, { useCallback, useEffect, useRef, type ReactElement } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type ListViewToken,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useArrivedItems } from '../../hooks/useArrivedItems';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  COMMENTS_CARD_TITLE,
  newCommentAnnouncement,
  newCommentsPillText,
  NO_COMMENTS_TEXT,
  SEE_MORE_COMMENTS_LABEL,
  type Comment,
} from '../../lib/comments';
import type { ScrapAuthorDisplay } from '../../lib/scraps';
import { social } from '../socialTokens';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { Button, InlineMessage } from '../ui';
import { NewItemsPill } from './NewItemsPill';
import { SocialItem } from './SocialItem';

type CommentListProps = {
  comments: readonly Comment[];
  /** Entraram com a tela aberta: tag "Novo", anúncio e pílula. */
  arrivedIds: ReadonlySet<string>;
  /** O cartão da postagem, acima dos comentários. */
  header: ReactElement;
  authorOf: (comment: Comment) => ScrapAuthorDisplay;
  dateOf: (comment: Comment) => string;
  accessibilityLabelOf: (comment: Comment) => string;
  /** `undefined` = sem "…" neste comentário. */
  menuFor: (comment: Comment) => (() => void) | undefined;
  /** "Denunciar" no leitor de tela; `undefined` = conteúdo meu (SOC-09). */
  reportFor?: (comment: Comment) => (() => void) | undefined;
  onPressAuthor: (comment: Comment, author: ScrapAuthorDisplay) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  onLoadMore: () => void;
  /** Muda depois de um envio meu: a lista desce até o fim. */
  scrollToEndRequest: number;
};

const VIEWABILITY = { itemVisiblePercentThreshold: 50 };
// Perto do fim (em pontos): o comentário novo é mostrado rolando até ele.
const NEAR_END_DISTANCE = 120;

/**
 * Postagem e o cartão "Comentários", mais antigo primeiro, com "Ver mais
 * comentários" no fim (design social SOC-06). Comentário novo entra no fim:
 * perto do fim, a lista desce até ele; lendo mais acima, a lista não pula e
 * aparece a pílula "{n} novos comentários" (design social §4).
 */
export function CommentList({
  comments,
  arrivedIds,
  header,
  authorOf,
  dateOf,
  accessibilityLabelOf,
  menuFor,
  reportFor,
  onPressAuthor,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
  scrollToEndRequest,
}: CommentListProps) {
  const styles = useThemedStyles(createStyles);
  const listRef = useRef<FlatList<Comment>>(null);
  const isNearEnd = useRef(true);
  const announcementOf = useCallback(
    (comment: Comment) => newCommentAnnouncement(authorOf(comment).name),
    [authorOf],
  );
  const { unseenCount, markVisible } = useArrivedItems(
    comments,
    arrivedIds,
    announcementOf,
  );
  const handleViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) =>
      markVisible(viewableItems.map(token => token.key)),
  ).current;
  const scrollToEnd = useCallback(
    () => listRef.current?.scrollToEnd({ animated: true }),
    [],
  );

  useEffect(() => {
    if (unseenCount > 0 && isNearEnd.current) {
      scrollToEnd();
    }
  }, [unseenCount, scrollToEnd]);

  useEffect(() => {
    if (scrollToEndRequest > 0) {
      scrollToEnd();
    }
  }, [scrollToEndRequest, scrollToEnd]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    isNearEnd.current =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - NEAR_END_DISTANCE;
  };

  const lastIndex = comments.length - 1;
  const hasFooter = hasMore || loadMoreError !== null;

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        data={comments}
        keyExtractor={comment => comment.id}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onScroll={handleScroll}
        scrollEventThrottle={100}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={VIEWABILITY}
        ListHeaderComponent={
          <View>
            {header}
            <View style={[styles.cardSegment, styles.cardTop, styles.titleRow]}>
              <Text style={styles.title} accessibilityRole="header">
                {COMMENTS_CARD_TITLE}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.cardSegment, styles.cardBottom]}>
            <Text style={styles.empty}>{NO_COMMENTS_TEXT}</Text>
          </View>
        }
        renderItem={({ item: comment, index }) => {
          const author = authorOf(comment);
          return (
            <View
              style={[
                styles.cardSegment,
                index === lastIndex && !hasFooter && styles.cardBottom,
              ]}
            >
              {index > 0 && <View style={styles.divider} />}
              <SocialItem
                variant="comment"
                authorUid={comment.authorUid}
                authorName={author.name}
                authorPhoto={author.photo}
                dateText={dateOf(comment)}
                text={comment.text}
                accessibilityLabel={accessibilityLabelOf(comment)}
                isNew={arrivedIds.has(comment.id)}
                onPressAuthor={
                  author.isContact ? () => onPressAuthor(comment, author) : undefined
                }
                onOpenMenu={menuFor(comment)}
                onReport={reportFor?.(comment)}
              />
            </View>
          );
        }}
        ListFooterComponent={
          comments.length > 0 && hasFooter ? (
            <View style={[styles.cardSegment, styles.cardBottom, styles.footer]}>
              <InlineMessage tone="error" message={loadMoreError} />
              <Button
                title={SEE_MORE_COMMENTS_LABEL}
                variant="text"
                isLoading={isLoadingMore}
                onPress={onLoadMore}
              />
            </View>
          ) : undefined
        }
      />
      {unseenCount > 0 && (
        <View style={styles.pill} pointerEvents="box-none">
          <NewItemsPill
            label={newCommentsPillText(unseenCount)}
            direction="down"
            onPress={scrollToEnd}
          />
        </View>
      )}
    </View>
  );
}

// O divisor começa depois do avatar de 32, como no ListItem.
const TEXT_INSET = sizes.avatar.sm + spacing.ms;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada, como o perfil (screens.md §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    cardSegment: {
      marginHorizontal: social.card.marginHorizontal,
      paddingHorizontal: social.card.paddingHorizontal,
      backgroundColor: c.surface,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
    },
    cardTop: {
      marginTop: social.card.gap,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopLeftRadius: social.card.radius,
      borderTopRightRadius: social.card.radius,
    },
    cardBottom: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomLeftRadius: social.card.radius,
      borderBottomRightRadius: social.card.radius,
      paddingBottom: spacing.xs,
    },
    titleRow: { paddingTop: spacing.md, paddingBottom: spacing.xs },
    title: { ...typography.labelSmall, color: c.onSurfaceVariant },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: TEXT_INSET,
      backgroundColor: c.outlineVariant,
    },
    footer: { gap: spacing.sm, paddingBottom: spacing.sm },
    empty: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      paddingVertical: spacing.md,
    },
    pill: {
      position: 'absolute',
      bottom: social.live.pillOffset,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
  });
