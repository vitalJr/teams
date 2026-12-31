import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type AccessibilityActionEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInAppNoticeMotion } from '../../hooks/useInAppNoticeMotion';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  noticeDragOffset,
  noticeRelease,
} from '../../lib/notice-gesture';
import type { MessagePreview } from '../../lib/format';
import type { NoticeLeaveReason, ShownNotice } from '../../lib/notice-slot';
import {
  elevation,
  iconSize,
  maxFontScale,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import {
  InAppNoticeLeading,
  type InAppNoticeLeadingKind,
} from './InAppNoticeLeading';

/** Conteúdo de um aviso dentro do app (components.md, InAppNotice). */
export type InAppNoticeContent = {
  leading: InAppNoticeLeadingKind;
  /** Encolhe e corta com "…" primeiro (nome do grupo). */
  title: string;
  /** Fim do título sempre inteiro (" · {autor} mencionou você", STEP-MEN-02). */
  titleFixed?: string;
  text: string;
  textIcon?: MessagePreview['icon'];
  /** Lido pelo leitor de tela ao aparecer e como rótulo do cartão. */
  announcement: string;
  hint: string;
  onPress: () => void;
};

type InAppNoticeProps = {
  notice: ShownNotice<InAppNoticeContent>;
  /** Dedo no cartão: o tempo pausa. */
  onHoldStart: () => void;
  /** Dedo solto sem dispensar: o tempo volta a contar o que faltava. */
  onHoldEnd: () => void;
  onLeave: (reason: NoticeLeaveReason) => void;
  /** A animação de saída terminou. */
  onExited: (noticeKey: number) => void;
};

/** Altura máxima do cartão (fonte em 200%), usada para sair de vista por cima. */
const MAX_CARD_HEIGHT = 140;
const MIN_CARD_HEIGHT = 62;
/** Com a fonte a partir de 130%, o texto pode ter 2 linhas (D35). */
const TWO_LINES_FONT_SCALE = 1.3;

const DISMISS_ACTION = 'dismiss';
const ACCESSIBILITY_ACTIONS = [
  { name: 'activate' },
  { name: DISMISS_ACTION, label: 'Dispensar aviso' },
];

/**
 * Cartão do aviso no topo da tela (screens.md §19): tocar abre o destino,
 * deslizar para cima dispensa. Fica abaixo da barra de status e do entalhe.
 */
export function InAppNotice({
  notice,
  onHoldStart,
  onHoldEnd,
  onLeave,
  onExited,
}: InAppNoticeProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [isPressed, setIsPressed] = useState(false);
  const top = insets.top + spacing.sm;
  const motionValues = useInAppNoticeMotion({
    noticeKey: notice.key,
    leaving: notice.leaving,
    hiddenOffset: MAX_CARD_HEIGHT + top,
    onExited,
  });
  const { content } = notice;

  // O PanResponder é criado uma vez: lê sempre os valores mais recentes.
  const latest = useRef({ content, onHoldStart, onHoldEnd, onLeave });
  useEffect(() => {
    latest.current = { content, onHoldStart, onHoldEnd, onLeave };
  });
  const motionRef = useRef(motionValues);
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsPressed(true);
        latest.current.onHoldStart();
      },
      onPanResponderMove: (_event, gesture) =>
        motionRef.current.translateY.setValue(noticeDragOffset(gesture.dy)),
      onPanResponderRelease: (_event, gesture) => {
        setIsPressed(false);
        const release = noticeRelease(gesture.dx, gesture.dy, gesture.vy);
        if (release === 'tap') {
          latest.current.onLeave('tap');
          latest.current.content.onPress();
        } else if (release === 'dismiss') {
          latest.current.onLeave('swipe');
        } else {
          motionRef.current.settle();
          latest.current.onHoldEnd();
        }
      },
      onPanResponderTerminate: () => {
        setIsPressed(false);
        motionRef.current.settle();
        latest.current.onHoldEnd();
      },
    }),
  );

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === DISMISS_ACTION) {
      onLeave('swipe');
      return;
    }
    onLeave('tap');
    content.onPress();
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.layer,
        {
          top,
          left: spacing.sm + insets.left,
          right: spacing.sm + insets.right,
        },
      ]}
    >
      <Animated.View
        {...panResponder.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={content.announcement}
        accessibilityHint={content.hint}
        accessibilityActions={ACCESSIBILITY_ACTIONS}
        onAccessibilityAction={handleAccessibilityAction}
        onAccessibilityEscape={() => onLeave('swipe')}
        style={[
          styles.card,
          {
            opacity: motionValues.opacity,
            transform: [{ translateY: motionValues.translateY }],
          },
        ]}
      >
        <Animated.View
          style={[styles.row, { opacity: motionValues.contentOpacity }]}
        >
          <InAppNoticeLeading leading={content.leading} />
          <View style={styles.texts}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.title, styles.titleShrink]}
                numberOfLines={1}
                maxFontSizeMultiplier={maxFontScale.default}
              >
                {content.title}
              </Text>
              {content.titleFixed !== undefined && (
                <Text
                  style={styles.title}
                  numberOfLines={1}
                  maxFontSizeMultiplier={maxFontScale.default}
                >
                  {content.titleFixed}
                </Text>
              )}
            </View>
            <View style={styles.textRow}>
              {content.textIcon !== undefined && (
                <Ionicons
                  name={content.textIcon}
                  size={iconSize.sm}
                  color={colors.onSurfaceVariant}
                />
              )}
              <Text
                style={styles.text}
                numberOfLines={fontScale >= TWO_LINES_FONT_SCALE ? 2 : 1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={maxFontScale.default}
              >
                {content.text}
              </Text>
            </View>
          </View>
        </Animated.View>
        {isPressed && <View pointerEvents="none" style={styles.pressed} />}
      </Animated.View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    layer: { position: 'absolute', alignItems: 'center' },
    card: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      minHeight: MIN_CARD_HEIGHT,
      justifyContent: 'center',
      padding: spacing.ms,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: c.outlineVariant,
      backgroundColor: c.surfaceRaised,
      ...elevation.level2,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
    texts: { flex: 1 },
    titleRow: { flexDirection: 'row' },
    title: { ...typography.labelSmall, color: c.onSurface },
    titleShrink: { flexShrink: 1 },
    textRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    text: { flex: 1, ...typography.bodySmall, color: c.onSurfaceVariant },
    pressed: {
      ...StyleSheet.absoluteFill,
      borderRadius: radius.lg,
      backgroundColor: c.pressedOverlay,
    },
  });
