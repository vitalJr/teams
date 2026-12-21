import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { motion } from '../components/theme';
import type { NoticeLeaveReason } from '../lib/notice-slot';
import { useReduceMotion } from './useReduceMotion';

const [x1, y1, x2, y2] = motion.easing.standard;
const standardEasing = Easing.bezier(x1 ?? 0, y1 ?? 0, x2 ?? 1, y2 ?? 1);

const animate = (value: Animated.Value, toValue: number, duration: number) =>
  Animated.timing(value, {
    toValue,
    duration,
    easing: standardEasing,
    useNativeDriver: true,
  });

type NoticeMotionInput = {
  noticeKey: number;
  leaving: NoticeLeaveReason | null;
  /** Distância até sair de vista por cima (altura + área segura). */
  hiddenOffset: number;
  onExited: (noticeKey: number) => void;
};

/**
 * Animações do aviso (screens.md §19, "Estados"): entra descendo com
 * opacidade, troca só o conteúdo com fade quando é substituído, sai para cima
 * (por toque, só fade). Com "Reduzir movimento", só opacidade.
 */
export function useInAppNoticeMotion({
  noticeKey,
  leaving,
  hiddenOffset,
  onExited,
}: NoticeMotionInput) {
  const isReduceMotion = useReduceMotion();
  const [initialOffset] = useState(isReduceMotion ? 0 : -hiddenOffset);
  const translateY = useRef(new Animated.Value(initialOffset)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const firstKey = useRef(noticeKey);

  // Entrada, ou volta à posição quando um aviso novo chega durante a saída.
  useEffect(() => {
    if (leaving !== null) {
      return undefined;
    }
    const duration = isReduceMotion
      ? motion.duration.fast
      : motion.duration.normal;
    const animations = [
      animate(translateY, 0, duration),
      animate(opacity, 1, duration),
    ];
    if (noticeKey !== firstKey.current) {
      contentOpacity.setValue(0);
      animations.push(animate(contentOpacity, 1, motion.duration.fast));
    }
    const entering = Animated.parallel(animations);
    entering.start();
    return () => entering.stop();
  }, [noticeKey, leaving, isReduceMotion, translateY, opacity, contentOpacity]);

  useEffect(() => {
    if (leaving === null) {
      return undefined;
    }
    const isFadeOnly = isReduceMotion || leaving === 'tap';
    const exiting = Animated.parallel([
      animate(opacity, 0, motion.duration.fast),
      ...(isFadeOnly
        ? []
        : [animate(translateY, -hiddenOffset, motion.duration.fast)]),
    ]);
    exiting.start(({ finished }) => {
      if (finished) {
        onExited(noticeKey);
      }
    });
    return () => exiting.stop();
  }, [
    leaving,
    noticeKey,
    isReduceMotion,
    hiddenOffset,
    onExited,
    translateY,
    opacity,
  ]);

  /** Volta à posição depois de um arraste que não dispensou. */
  const settle = () => animate(translateY, 0, motion.duration.normal).start();

  return { translateY, opacity, contentOpacity, settle };
}
