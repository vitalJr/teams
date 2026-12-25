import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { radius, sizes, spacing, type ColorTokens } from '../theme';

const BUBBLES = [
  { id: 'a', isMine: false, width: '60%' },
  { id: 'b', isMine: true, width: '45%' },
  { id: 'c', isMine: false, width: '70%' },
  { id: 'd', isMine: true, width: '55%' },
] as const;

/** Carregamento do chat: 4 balões alternados; no grupo, os da esquerda com o círculo de 28 (§25.5). */
export function ChatSkeleton({
  withAvatars = false,
}: {
  withAvatars?: boolean;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      accessible
      accessibilityLabel="Carregando"
      accessibilityState={{ busy: true }}
      style={styles.container}
    >
      {BUBBLES.map(bubble => {
        const bubbleView = (
          <View
            key={bubble.id}
            style={[
              styles.bubble,
              bubble.isMine ? styles.mine : styles.theirs,
              { width: bubble.width },
            ]}
          />
        );
        if (!withAvatars || bubble.isMine) {
          return bubbleView;
        }
        return (
          <View key={bubble.id} style={styles.withAvatar}>
            <View style={styles.avatar} />
            {bubbleView}
          </View>
        );
      })}
    </View>
  );
}

const BUBBLE_HEIGHT = 40;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'flex-end',
      gap: spacing.sm,
      paddingVertical: spacing.md,
    },
    bubble: {
      height: BUBBLE_HEIGHT,
      borderRadius: radius.xl,
      backgroundColor: c.surfaceVariant,
    },
    mine: { alignSelf: 'flex-end' },
    theirs: { alignSelf: 'flex-start' },
    withAvatar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: spacing.ms,
    },
    avatar: {
      width: sizes.avatar.xs,
      height: sizes.avatar.xs,
      borderRadius: radius.pill,
      backgroundColor: c.surfaceVariant,
    },
  });
