import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { FEED_PROMPT_TEXT, NEW_POST_TITLE } from '../../lib/posts';
import { social } from '../socialTokens';
import { radius, sizes, spacing, typography, type ColorTokens } from '../theme';
import { Avatar, IconButton } from '../ui';

export const PROMPT_PHOTO_LABEL = 'Nova postagem com foto';

type FeedPromptCardProps = {
  uid: string;
  name: string;
  photo?: string;
  onOpen: () => void;
  /** O ícone de imagem abre a Nova postagem já com a galeria. */
  onOpenWithPhoto: () => void;
};

/** Primeiro item das Novidades: "O que há de novo?" (design social SOC-04). */
export function FeedPromptCard({
  uid,
  name,
  photo,
  onOpen,
  onOpenWithPhoto,
}: FeedPromptCardProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.card}>
      <Avatar name={name} uid={uid} photo={photo} size="md" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={NEW_POST_TITLE}
        accessibilityHint={FEED_PROMPT_TEXT}
        onPress={onOpen}
        style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}
      >
        <Text style={styles.placeholder}>{FEED_PROMPT_TEXT}</Text>
      </Pressable>
      <IconButton icon="image-outline" label={PROMPT_PHOTO_LABEL} onPress={onOpenWithPhoto} />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      marginHorizontal: social.card.marginHorizontal,
      paddingLeft: social.card.paddingHorizontal,
      paddingRight: spacing.xs,
      paddingVertical: spacing.ms,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
    },
    field: {
      flex: 1,
      minHeight: sizes.touchTarget,
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
    fieldPressed: { backgroundColor: c.pressedOverlay },
    placeholder: { ...typography.body, color: c.onSurfaceVariant },
  });
