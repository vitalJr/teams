import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PostLikeState } from '../../hooks/usePostLikes';
import { useThemedStyles } from '../../hooks/useTheme';
import { likeCountAccessibilityLabel, likeCountText } from '../../lib/likes';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { LikeButton } from './LikeButton';

/**
 * Rodapé do `PostCard` no SOC-05: "12 curtidas" (some com 0; o toque abre
 * quem curtiu) e a barra de ações com "Curtir". "Comentar" entra no SOC-06.
 */
export function PostLikesFooter({ isLiked, count, onToggle, onOpenLikes }: PostLikeState) {
  const styles = useThemedStyles(createStyles);
  const countText = likeCountText(count);

  return (
    <View>
      {countText !== null && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={likeCountAccessibilityLabel(count)}
          onPress={onOpenLikes}
          hitSlop={spacing.ms}
          style={styles.countButton}
        >
          <Text style={styles.count}>{countText}</Text>
        </Pressable>
      )}
      <View style={styles.actions}>
        <LikeButton isLiked={isLiked} onPress={onToggle} />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    countButton: {
      alignSelf: 'flex-start',
      minHeight: sizes.touchTarget / 2,
      justifyContent: 'center',
      marginBottom: spacing.xs,
    },
    count: { ...typography.bodySmall, color: c.onSurfaceVariant },
    actions: {
      flexDirection: 'row',
      paddingTop: spacing.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.outlineVariant,
    },
  });
