import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { useThemedStyles } from '../../hooks/useTheme';

type MessageBubbleProps = { text: string; isMine: boolean };

export function MessageBubble({ text, isMine }: MessageBubbleProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.row, isMine ? styles.rowMine : styles.rowTheirs]}>
      <Text style={[styles.bubble, isMine ? styles.mine : styles.theirs]}>
        {text}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { marginVertical: spacing.xs },
    rowMine: { alignItems: 'flex-end', marginLeft: 48 },
    rowTheirs: { alignItems: 'flex-start', marginRight: 48 },
    bubble: {
      fontSize: 17,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    mine: { backgroundColor: c.primary, color: c.onPrimary },
    theirs: { backgroundColor: c.surface, color: c.onSurface },
  });
