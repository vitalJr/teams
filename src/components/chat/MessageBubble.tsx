import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { bubbleCorners } from '../../lib/bubble-corners';
import {
  bubbleAccessibilityLabel,
  failureLineText,
  type DeliveryStatus,
} from '../../lib/delivery-status';
import type { BubblePosition } from '../../lib/message-groups';
import { radius, sizes, spacing, typography, type ColorTokens } from '../theme';
import { BubbleMeta } from './BubbleMeta';
import { FailureLine } from './FailureLine';

type MessageBubbleProps = {
  text: string;
  /** Hora já formatada ("14:05"). */
  time: string;
  isMine: boolean;
  /** Nome lido pelo leitor de tela ("Você" nas minhas). */
  authorName: string;
  position: BubblePosition;
  /** Só nas minhas: "enviando" (relógio), "enviada" (✓) ou "falhou" (alerta). */
  status?: DeliveryStatus;
  /** Na falha: o motivo da recusa (sem "Tentar de novo") ou `null`. */
  failureReason?: string | null;
  /** Na falha: abre o menu da mensagem (FR-DLV-003). */
  onPressFailed?: () => void;
};

/** Balão de mensagem com a hora; mensagens seguidas formam um grupo (D13). */
export function MessageBubble({
  text,
  time,
  isMine,
  authorName,
  position,
  status,
  failureReason = null,
  onPressFailed,
}: MessageBubbleProps) {
  const styles = useThemedStyles(createStyles);
  const startsGroup = position === 'single' || position === 'first';
  const isFailed = status === 'failed';
  const accessibilityLabel = bubbleAccessibilityLabel(
    isMine ? 'Você' : authorName,
    time,
    text,
    status,
    failureReason,
  );
  const rowStyle = [
    styles.row,
    isMine ? styles.rowMine : styles.rowTheirs,
    startsGroup ? styles.groupStart : styles.groupContinues,
  ];
  const bubble = (
    <View
      style={[
        styles.bubble,
        isMine ? styles.mine : styles.theirs,
        bubbleCorners(isMine, position, radius.xl, radius.xs),
      ]}
    >
      <Text
        selectable={!isFailed}
        style={[styles.text, isMine ? styles.textMine : styles.textTheirs]}
      >
        {text}
      </Text>
      <BubbleMeta time={time} isMine={isMine} status={status} />
    </View>
  );

  if (!isFailed) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={rowStyle}>
        {bubble}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Toque duas vezes para ver as opções"
      onPress={onPressFailed}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
    >
      {bubble}
      <FailureLine text={failureLineText(failureReason)} />
    </Pressable>
  );
}

const PRESSED_OPACITY = 0.7;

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
    text: { ...typography.body },
    textMine: { color: c.onBubbleMine },
    textTheirs: { color: c.onBubbleTheirs },
    pressed: { opacity: PRESSED_OPACITY },
  });
