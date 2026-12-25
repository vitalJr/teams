import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { bubbleCorners } from '../../lib/bubble-corners';
import {
  failureLineText,
  type DeliveryStatus,
} from '../../lib/delivery-status';
import {
  IMAGE_LOAD_FAILED_SHORT_TEXT,
  IMAGE_LOAD_FAILED_TEXT,
  imageAccessibilityLabel,
  imageFrameSize,
  imageMaxSide,
} from '../../lib/image-message';
import type { BubblePosition } from '../../lib/message-groups';
import {
  menuAccessibilityActions,
  menuOptionFromAction,
  MESSAGE_ACTIONS_HINT,
  type MessageMenuOption,
} from '../../lib/message-menu';
import {
  radius,
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import { BubbleMeta } from './BubbleMeta';
import { FailureLine } from './FailureLine';
import { ImageFrame, type ImageBubbleState } from './ImageFrame';
import { LeadingRow, type BubbleLeading } from './BubbleLeading';
import { SENDER_INDENT } from './SenderLabel';

type ImageBubbleProps = {
  /** Miniatura (data URL) gravada na mensagem. */
  thumbnail: string;
  /** Dimensões da imagem completa (1 a 1024), gravadas na mensagem. */
  width: number;
  height: number;
  /** Legenda; vazia quando não há. */
  caption: string;
  /** Hora já formatada ("14:05"). */
  time: string;
  isMine: boolean;
  /** Nome lido pelo leitor de tela ("você" nas minhas). */
  authorName: string;
  position: BubblePosition;
  /** Só nas minhas. */
  status?: DeliveryStatus;
  state: ImageBubbleState;
  /** Imagem completa desta sessão, quando `state` é `loaded`. */
  fullImage?: string;
  /** A imagem completa não pôde ser exibida: o balão volta a `error`. */
  onFullImageError: () => void;
  onPress: () => void;
  /** Envio com falha: o motivo da recusa (sem "Tentar de novo") ou `null`. */
  failureReason?: string | null;
  /** Envio com falha: o toque abre o menu da mensagem (FR-ATT-004). */
  onPressFailed?: () => void;
  /** Mensagem enviada: itens do menu de segurar (vazio = sem menu, screens.md §24.1). */
  menuOptions?: readonly MessageMenuOption[];
  /** Segurar: abre o menu; o toque continua abrindo a imagem. */
  onLongPress?: () => void;
  /** Ação do menu escolhida pelo leitor de tela. */
  onMenuAction?: (option: MessageMenuOption) => void;
  /** Só em grupos, nas mensagens dos outros: nome e avatar do autor (D44). */
  leading?: BubbleLeading;
};

const IMAGE_CORNER = radius.xl - 4;
const IMAGE_CORNER_GROUPED = 2;

/** Mesma dica do balão de texto com falha (MessageBubble). */
const FAILED_SEND_HINT = 'Toque duas vezes para ver as opções';

const HINTS: Record<ImageBubbleState, string | undefined> = {
  thumbnail: 'Abre a imagem.',
  loaded: 'Abre a imagem.',
  error: 'Tenta carregar de novo.',
  loading: undefined,
};

/** Balão de imagem (components.md, ImageBubble): toque baixa e abre a foto. */
export function ImageBubble({
  thumbnail,
  width,
  height,
  caption,
  time,
  isMine,
  authorName,
  position,
  status,
  state,
  fullImage,
  onFullImageError,
  onPress,
  failureReason = null,
  onPressFailed,
  menuOptions = [],
  onLongPress,
  onMenuAction,
  leading,
}: ImageBubbleProps) {
  const styles = useThemedStyles(createStyles);
  const window = useWindowDimensions();
  const hasLeading = leading !== undefined && !isMine;
  // A lista tem 12 de margem dos dois lados (MessageList); no grupo, o avatar ocupa mais 40.
  const maxSide = imageMaxSide(
    sizes.chatImageMax,
    window.width - 2 * spacing.ms - (hasLeading ? SENDER_INDENT : 0),
  );
  const frame = imageFrameSize(width, height, maxSide);
  const hasCaption = caption !== '';
  // A falha do envio vem antes da imagem: o toque abre o menu dela, como no texto.
  const isSendFailed = status === 'failed' && onPressFailed !== undefined;
  const options = isSendFailed ? [] : menuOptions;
  const hasMenu = options.length > 0;
  const hint = isSendFailed
    ? FAILED_SEND_HINT
    : [HINTS[state], hasMenu ? MESSAGE_ACTIONS_HINT : undefined]
        .filter(part => part !== undefined)
        .join(' ') || undefined;
  useAnnounceLoadFailure(state);

  const startsGroup = position === 'single' || position === 'first';
  const rowStyle = hasLeading
    ? []
    : [
        styles.row,
        isMine ? styles.rowMine : styles.rowTheirs,
        startsGroup ? styles.groupStart : styles.groupContinues,
      ];

  const bubble = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={imageAccessibilityLabel({
        author: authorName,
        time,
        caption,
        status,
        failureReason,
        isLoading: state === 'loading',
      })}
      accessibilityHint={hint}
      accessibilityState={{ busy: state === 'loading' }}
      accessibilityActions={menuAccessibilityActions(options)}
      onAccessibilityAction={event => {
        const option = menuOptionFromAction(
          event.nativeEvent.actionName,
          options,
        );
        if (option !== undefined) {
          onMenuAction?.(option);
        }
      }}
      onPress={isSendFailed ? onPressFailed : onPress}
      onLongPress={hasMenu ? onLongPress : undefined}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.bubble,
          isMine ? styles.mine : styles.theirs,
          bubbleCorners(isMine, position, radius.xl, radius.xs),
        ]}
      >
        <ImageFrame
          thumbnail={thumbnail}
          fullImage={fullImage}
          onFullImageError={onFullImageError}
          state={state}
          size={frame}
          corners={bubbleCorners(
            isMine,
            position,
            IMAGE_CORNER,
            IMAGE_CORNER_GROUPED,
          )}
          timePill={hasCaption ? undefined : { time, status }}
        />
        {hasCaption && (
          <View style={{ width: frame.width }}>
            <Text
              style={[
                styles.caption,
                isMine ? styles.captionMine : styles.captionTheirs,
              ]}
            >
              {caption}
            </Text>
            <View style={styles.meta}>
              <BubbleMeta time={time} isMine={isMine} status={status} />
            </View>
          </View>
        )}
      </View>
      {isSendFailed && <FailureLine text={failureLineText(failureReason)} />}
      {!isSendFailed && state === 'error' && (
        <FailureLine text={IMAGE_LOAD_FAILED_TEXT} />
      )}
    </Pressable>
  );
  if (hasLeading) {
    return (
      <LeadingRow leading={leading} startsGroup={startsGroup}>
        {bubble}
      </LeadingRow>
    );
  }
  return bubble;
}

/** Anuncia a falha uma vez, quando o balão passa a `error` (screens.md §17.9). */
function useAnnounceLoadFailure(state: ImageBubbleState) {
  const previous = useRef(state);
  useEffect(() => {
    if (state === 'error' && previous.current !== 'error') {
      AccessibilityInfo.announceForAccessibility(IMAGE_LOAD_FAILED_SHORT_TEXT);
    }
    previous.current = state;
  }, [state]);
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { width: '100%' },
    rowMine: { alignItems: 'flex-end' },
    rowTheirs: { alignItems: 'flex-start' },
    groupStart: { marginTop: spacing.sm },
    groupContinues: { marginTop: spacing.xxs },
    bubble: { padding: spacing.xs },
    mine: { backgroundColor: c.bubbleMine },
    theirs: { backgroundColor: c.bubbleTheirs },
    caption: {
      ...typography.body,
      paddingTop: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingBottom: 2,
    },
    captionMine: { color: c.onBubbleMine },
    captionTheirs: { color: c.onBubbleTheirs },
    meta: { paddingHorizontal: spacing.sm, paddingBottom: 2 },
    pressed: { opacity: stateOpacity.pressed },
  });
