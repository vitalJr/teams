import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  bubbleAccessibilityLabel,
  type DeliveryStatus,
} from '../../lib/delivery-status';
import type { BubblePosition } from '../../lib/message-groups';
import {
  iconSize,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

type MessageBubbleProps = {
  text: string;
  /** Hora já formatada ("14:05"). */
  time: string;
  isMine: boolean;
  /** Nome lido pelo leitor de tela ("Você" nas minhas). */
  authorName: string;
  position: BubblePosition;
  /** Só nas minhas: "enviando" (relógio) ou "enviada" (✓). */
  status?: DeliveryStatus;
};

const STATUS_ICON = {
  sending: 'time-outline',
  sent: 'checkmark',
} as const;

/** Balão de mensagem com a hora; mensagens seguidas formam um grupo (D13). */
export function MessageBubble({
  text,
  time,
  isMine,
  authorName,
  position,
  status,
}: MessageBubbleProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const startsGroup = position === 'single' || position === 'first';

  return (
    <View
      accessible
      accessibilityLabel={bubbleAccessibilityLabel(
        isMine ? 'Você' : authorName,
        time,
        text,
        status,
      )}
      style={[
        styles.row,
        isMine ? styles.rowMine : styles.rowTheirs,
        startsGroup ? styles.groupStart : styles.groupContinues,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isMine ? styles.mine : styles.theirs,
          cornerStyle(styles, isMine, position),
        ]}
      >
        <Text
          selectable
          style={[styles.text, isMine ? styles.textMine : styles.textTheirs]}
        >
          {text}
        </Text>
        <View style={styles.meta}>
          <Text
            style={[styles.time, isMine ? styles.timeMine : styles.timeTheirs]}
          >
            {time}
          </Text>
          {status !== undefined && (
            <Ionicons
              name={STATUS_ICON[status]}
              size={STATUS_ICON_SIZE}
              color={
                isMine ? colors.onBubbleMineMuted : colors.onBubbleTheirsMuted
              }
            />
          )}
        </View>
      </View>
    </View>
  );
}

const STATUS_ICON_SIZE = iconSize.sm - 2;

type Styles = ReturnType<typeof createStyles>;

/** Cantos "colados" do lado do autor conforme a posição no grupo. */
function cornerStyle(
  styles: Styles,
  isMine: boolean,
  position: BubblePosition,
) {
  switch (position) {
    case 'first':
      return isMine ? styles.mineFirst : styles.theirsFirst;
    case 'middle':
      return isMine ? styles.mineMiddle : styles.theirsMiddle;
    case 'last':
      return isMine ? styles.mineLast : styles.theirsLast;
    case 'single':
      return undefined;
  }
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { width: '100%' },
    rowMine: { alignItems: 'flex-end' },
    rowTheirs: { alignItems: 'flex-start' },
    groupStart: { marginTop: spacing.sm },
    groupContinues: { marginTop: spacing.xxs },
    bubble: {
      maxWidth: sizes.bubbleMaxWidth,
      paddingTop: spacing.sm,
      paddingHorizontal: spacing.ms,
      paddingBottom: 6,
      borderRadius: radius.xl,
    },
    mine: { backgroundColor: c.bubbleMine },
    theirs: { backgroundColor: c.bubbleTheirs },
    mineFirst: { borderBottomRightRadius: radius.xs },
    mineMiddle: {
      borderTopRightRadius: radius.xs,
      borderBottomRightRadius: radius.xs,
    },
    mineLast: { borderTopRightRadius: radius.xs },
    theirsFirst: { borderBottomLeftRadius: radius.xs },
    theirsMiddle: {
      borderTopLeftRadius: radius.xs,
      borderBottomLeftRadius: radius.xs,
    },
    theirsLast: { borderTopLeftRadius: radius.xs },
    text: { ...typography.body },
    textMine: { color: c.onBubbleMine },
    textTheirs: { color: c.onBubbleTheirs },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-end',
      gap: spacing.xxs,
      marginTop: 2,
    },
    time: { ...typography.caption },
    timeMine: { color: c.onBubbleMineMuted },
    timeTheirs: { color: c.onBubbleTheirsMuted },
  });
