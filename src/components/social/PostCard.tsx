import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  postAccessibilityLabel,
  postPhotoAccessibilityLabel,
  type Post,
} from '../../lib/posts';
import { social } from '../socialTokens';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar, IconButton } from '../ui';
import { PostPhoto } from './PostPhoto';
import {
  ITEM_OPTIONS_LABEL,
  OPEN_AUTHOR_PROFILE_LABEL,
  REPORT_ACTION_LABEL,
} from './SocialItem';

type PostCardProps = {
  post: Post;
  authorName: string;
  authorPhoto?: string;
  dateText: string;
  /** O nome em `primary` e o toque abrem o perfil do autor. */
  onPressAuthor?: () => void;
  /** Há ação (ex.: "Apagar postagem" na minha): "…" e toque longo abrem o menu. */
  onOpenMenu?: () => void;
  /** Postagem de outra pessoa: "Denunciar" direto no leitor de tela (SOC-09). */
  onReport?: () => void;
  /** Toque na foto: abre a foto completa. */
  onOpenPhoto: () => void;
  /** Rodapé: curtidas (SOC-05); comentários entram no SOC-06. */
  footer?: ReactNode;
};

/** Cartão de postagem (`PostCard`, design social §5 SOC-04 e §6). */
export function PostCard({
  post,
  authorName,
  authorPhoto,
  dateText,
  onPressAuthor,
  onOpenMenu,
  onReport,
  onOpenPhoto,
  footer,
}: PostCardProps) {
  const styles = useThemedStyles(createStyles);
  const accessibilityActions = [
    ...(onPressAuthor ? [{ label: OPEN_AUTHOR_PROFILE_LABEL, run: onPressAuthor }] : []),
    ...(onOpenMenu ? [{ label: ITEM_OPTIONS_LABEL, run: onOpenMenu }] : []),
    ...(onReport ? [{ label: REPORT_ACTION_LABEL, run: onReport }] : []),
  ];

  return (
    <View style={styles.card}>
      <Pressable
        accessible
        accessibilityLabel={postAccessibilityLabel(authorName, dateText, post)}
        accessibilityActions={accessibilityActions.map(action => ({
          name: action.label,
          label: action.label,
        }))}
        onAccessibilityAction={event =>
          accessibilityActions
            .find(action => action.label === event.nativeEvent.actionName)
            ?.run()
        }
        disabled={onOpenMenu === undefined}
        onLongPress={onOpenMenu}
        style={styles.body}
      >
        <View style={styles.header}>
          <Pressable
            disabled={onPressAuthor === undefined}
            onPress={onPressAuthor}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            <Avatar
              name={authorName}
              uid={post.authorUid}
              photo={authorPhoto}
              size="md"
            />
          </Pressable>
          <View style={styles.headerText}>
            <Text
              onPress={onPressAuthor}
              style={[styles.author, onPressAuthor !== undefined && styles.authorLink]}
            >
              {authorName}
            </Text>
            <Text style={styles.date}>{dateText}</Text>
          </View>
          {onOpenMenu !== undefined && (
            <View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              <IconButton
                icon="ellipsis-horizontal"
                label={ITEM_OPTIONS_LABEL}
                onPress={onOpenMenu}
              />
            </View>
          )}
        </View>
        {post.text !== undefined && <Text style={styles.text}>{post.text}</Text>}
      </Pressable>
      {post.photo !== undefined && (
        <PostPhoto
          authorUid={post.authorUid}
          postId={post.id}
          size={post.photo}
          accessibilityLabel={postPhotoAccessibilityLabel(authorName)}
          onOpen={onOpenPhoto}
        />
      )}
      {footer}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    card: {
      marginHorizontal: social.card.marginHorizontal,
      paddingHorizontal: social.card.paddingHorizontal,
      paddingTop: spacing.ms,
      paddingBottom: spacing.md,
      gap: spacing.sm,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
    },
    body: { gap: spacing.sm },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    headerText: { flex: 1, gap: spacing.xxs },
    author: { ...typography.labelSmall, color: c.onSurface },
    authorLink: { color: c.primary },
    date: { ...typography.caption, color: c.onSurfaceVariant },
    text: { ...typography.body, color: c.onSurface },
  });
