import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PostLikeState } from '../../hooks/usePostLikes';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  COMMENT_LABEL,
  commentCountAccessibilityLabel,
  commentCountText,
} from '../../lib/comments';
import { likeCountAccessibilityLabel, likeCountText } from '../../lib/likes';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { LikeButton } from './LikeButton';
import { PostActionButton } from './PostActionButton';

/** Comentários no rodapé (SOC-06): a contagem e "Comentar". */
export type PostCommentsFooterState = {
  count: number;
  /** "Comentar": abre a Postagem com o teclado aberto (ou foca o campo nela). */
  onComment: () => void;
  /** A contagem: abre a Postagem. */
  onOpenComments: () => void;
};

type PostLikesFooterProps = PostLikeState & { comments?: PostCommentsFooterState };

/**
 * Rodapé do `PostCard`: "12 curtidas · 3 comentários" (cada parte some com 0;
 * curtidas abrem quem curtiu, comentários abrem a Postagem) e a barra de
 * ações com "Curtir" e "Comentar" (design social SOC-05 e SOC-06).
 */
export function PostLikesFooter({
  isLiked,
  count,
  onToggle,
  onOpenLikes,
  comments,
}: PostLikesFooterProps) {
  const styles = useThemedStyles(createStyles);
  const likesText = likeCountText(count);
  const commentsText = comments === undefined ? null : commentCountText(comments.count);

  return (
    <View>
      {(likesText !== null || commentsText !== null) && (
        <View style={styles.counts}>
          {likesText !== null && (
            <CountButton
              text={likesText}
              accessibilityLabel={likeCountAccessibilityLabel(count)}
              onPress={onOpenLikes}
            />
          )}
          {likesText !== null && commentsText !== null && (
            <Text style={styles.count} importantForAccessibility="no">
              ·
            </Text>
          )}
          {comments !== undefined && commentsText !== null && (
            <CountButton
              text={commentsText}
              accessibilityLabel={commentCountAccessibilityLabel(comments.count)}
              onPress={comments.onOpenComments}
            />
          )}
        </View>
      )}
      <View style={styles.actions}>
        <LikeButton isLiked={isLiked} onPress={onToggle} />
        {comments !== undefined && (
          <PostActionButton
            label={COMMENT_LABEL}
            icon="chatbox-outline"
            onPress={comments.onComment}
          />
        )}
      </View>
    </View>
  );
}

function CountButton({
  text,
  accessibilityLabel,
  onPress,
}: {
  text: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.countButton}
    >
      <Text style={styles.count}>{text}</Text>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    counts: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: spacing.xs,
    },
    // 48 de altura sem `hitSlop`: no Android o toque fora do pai não chega (R-SOC-5).
    countButton: {
      minHeight: sizes.touchTarget,
      justifyContent: 'center',
    },
    count: { ...typography.bodySmall, color: c.onSurfaceVariant },
    actions: {
      flexDirection: 'row',
      paddingTop: spacing.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.outlineVariant,
    },
  });
