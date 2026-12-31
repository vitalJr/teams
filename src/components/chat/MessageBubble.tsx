import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { bubbleCorners } from '../../lib/bubble-corners';
import {
  bubbleAccessibilityLabel,
  failureLineText,
  type DeliveryStatus,
} from '../../lib/delivery-status';
import {
  DELETED_MESSAGE_ICON,
  DELETED_MESSAGE_TEXT,
  deletedBubbleAccessibilityLabel,
} from '../../lib/message-delete';
import type { BubblePosition } from '../../lib/message-groups';
import { MENTION_TO_ME_LABEL, type MentionPart } from '../../lib/mentions';
import {
  menuAccessibilityActions,
  menuOptionFromAction,
  MESSAGE_ACTIONS_HINT,
  type MessageMenuOption,
} from '../../lib/message-menu';
import {
  iconSize,
  radius,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import { BubbleMeta } from './BubbleMeta';
import { LeadingRow, type BubbleLeading } from './BubbleLeading';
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
  /** Mensagem enviada: itens do menu de segurar (vazio = sem menu, screens.md §24.1). */
  menuOptions?: readonly MessageMenuOption[];
  /** Segurar o balão: abre o menu da mensagem. */
  onLongPress?: () => void;
  /** Ação do menu escolhida pelo leitor de tela. */
  onMenuAction?: (option: MessageMenuOption) => void;
  /** Só em grupos, nas mensagens dos outros: nome e avatar do autor (D44). */
  leading?: BubbleLeading;
  /** Texto editado (W14): "(editada)" na hora e no rótulo acessível. */
  isEdited?: boolean;
  /** Apagada para todos (W15): "Mensagem apagada", só com a hora (§30.3). */
  isDeleted?: boolean;
  /** Só texto de grupo: o texto em trechos, com as menções destacadas (BR-MEN-005). */
  mentionParts?: readonly MentionPart[];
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
  menuOptions = [],
  onLongPress,
  onMenuAction,
  leading,
  isEdited = false,
  isDeleted = false,
  mentionParts,
}: MessageBubbleProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  // Véu só no toque longo (screens.md §24.1): nem no toque curto nem ao rolar.
  const [isHeld, setIsHeld] = useState(false);
  const startsGroup = position === 'single' || position === 'first';
  const isFailed = status === 'failed';
  const spokenAuthor = isMine ? 'Você' : authorName;
  const mentionsMe =
    mentionParts?.some(part => part.kind === 'mentionSelf') ?? false;
  const accessibilityLabel = isDeleted
    ? deletedBubbleAccessibilityLabel(spokenAuthor, time)
    : bubbleAccessibilityLabel(
        spokenAuthor,
        time,
        text,
        status,
        failureReason,
        isEdited,
      ) + (mentionsMe ? MENTION_TO_ME_LABEL : '');
  const mentionStyle = {
    mention: isMine ? styles.mentionMine : styles.mentionTheirs,
    mentionSelf: styles.mentionSelf,
    plain: undefined,
  };
  const rowStyle = [
    styles.row,
    isMine ? styles.rowMine : styles.rowTheirs,
    startsGroup ? styles.groupStart : styles.groupContinues,
  ];
  const bubbleStyle = [
    styles.bubble,
    isMine ? styles.mine : styles.theirs,
    bubbleCorners(isMine, position, radius.xl, radius.xs),
  ];
  // Sem `selectable`: a seleção do sistema disputaria o toque longo; "Copiar"
  // copia a mensagem inteira (BR-MSG-011).
  const content = isDeleted ? (
    <>
      <View style={styles.deletedLine}>
        <Ionicons
          name={DELETED_MESSAGE_ICON}
          size={iconSize.sm}
          color={isMine ? colors.onBubbleMineMuted : colors.onBubbleTheirsMuted}
        />
        <Text
          style={[
            styles.text,
            styles.deletedText,
            isMine ? styles.deletedMine : styles.deletedTheirs,
          ]}
        >
          {DELETED_MESSAGE_TEXT}
        </Text>
      </View>
      <BubbleMeta time={time} isMine={isMine} />
    </>
  ) : (
    <>
      <Text style={[styles.text, isMine ? styles.textMine : styles.textTheirs]}>
        {mentionParts === undefined
          ? text
          : mentionParts.map(part => (
              <Text key={part.start} style={mentionStyle[part.kind]}>
                {part.text}
              </Text>
            ))}
      </Text>
      <BubbleMeta
        time={time}
        isMine={isMine}
        status={status}
        isEdited={isEdited}
      />
    </>
  );

  if (!isFailed) {
    const hasMenu = menuOptions.length > 0;
    const pressable = (
      <Pressable
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={hasMenu ? MESSAGE_ACTIONS_HINT : undefined}
        accessibilityActions={menuAccessibilityActions(menuOptions)}
        onAccessibilityAction={event => {
          const option = menuOptionFromAction(
            event.nativeEvent.actionName,
            menuOptions,
          );
          if (option !== undefined) {
            onMenuAction?.(option);
          }
        }}
        onLongPress={
          hasMenu
            ? () => {
                setIsHeld(true);
                onLongPress?.();
              }
            : undefined
        }
        onPressOut={() => setIsHeld(false)}
        style={bubbleStyle}
      >
        {content}
        {isHeld && <View style={styles.overlay} />}
      </Pressable>
    );
    if (leading !== undefined && !isMine) {
      return (
        <LeadingRow leading={leading} startsGroup={startsGroup}>
          {pressable}
        </LeadingRow>
      );
    }
    return <View style={rowStyle}>{pressable}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Toque duas vezes para ver as opções"
      onPress={onPressFailed}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
    >
      <View style={bubbleStyle}>{content}</View>
      <FailureLine text={failureLineText(failureReason)} />
    </Pressable>
  );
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
      // Recorta o véu do toque longo nos cantos do balão.
      overflow: 'hidden',
    },
    mine: { backgroundColor: c.bubbleMine },
    theirs: { backgroundColor: c.bubbleTheirs },
    text: { ...typography.body },
    textMine: { color: c.onBubbleMine },
    textTheirs: { color: c.onBubbleTheirs },
    // Menções (design fase 6): peso 600 sempre; não é só cor.
    mentionMine: { color: c.onBubbleMine, fontWeight: '600' },
    mentionTheirs: { color: c.primary, fontWeight: '600' },
    mentionSelf: {
      color: c.onPrimaryContainer,
      backgroundColor: c.primaryContainer,
      fontWeight: '600',
    },
    deletedLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    deletedText: { fontStyle: 'italic' },
    deletedMine: { color: c.onBubbleMineMuted },
    deletedTheirs: { color: c.onBubbleTheirsMuted },
    pressed: { opacity: stateOpacity.pressed },
    // Véu do toque longo sobre o balão, não sobre a linha (screens.md §24.1).
    overlay: { ...StyleSheet.absoluteFill, backgroundColor: c.pressedOverlay },
  });
