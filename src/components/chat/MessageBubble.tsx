import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

type MessageBubbleProps = { text: string; isMine: boolean };

export function MessageBubble({ text, isMine }: MessageBubbleProps) {
  return (
    <View style={[styles.row, isMine ? styles.rowMine : styles.rowTheirs]}>
      <Text style={[styles.bubble, isMine ? styles.mine : styles.theirs]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
  mine: { backgroundColor: colors.primary, color: colors.textOnPrimary },
  theirs: { backgroundColor: colors.surface, color: colors.text },
});
