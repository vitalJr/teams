import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { motion } from '../components/theme';
import {
  containSize,
  DOUBLE_TAP_DELAY_MS,
  doubleTapTransform,
  IDENTITY_TRANSFORM,
  isTap,
  MIN_ZOOM,
  panTransform,
  pinchPoints,
  pinchTransform,
  shouldDismiss,
  type Point,
  type Size,
  type ZoomTransform,
} from '../lib/image-zoom';

type ZoomGestureOptions = {
  /** Tamanho da imagem (px da própria imagem). */
  imageSize: Size;
  /** Área do visualizador; ocupa a tela inteira, a partir do canto (0, 0). */
  containerSize: Size;
  /** Arrastar para baixo em 1× fecha (desligado com leitor de tela). */
  canDismiss: boolean;
  isReducedMotion: boolean;
  onSingleTap: () => void;
  onDismiss: () => void;
};

type GestureMode = 'pan' | 'pinch' | 'dismiss';

type ActiveGesture = {
  mode: GestureMode;
  start: ZoomTransform;
  startedAt: number;
  hadTwoFingers: boolean;
  startFocal: Point;
  startDistance: number;
};

/**
 * Pinça (1× a 4×), toque duplo (1× ↔ 2,5× no ponto tocado), arrastar com zoom,
 * toque simples e arrastar para baixo para fechar (components.md,
 * ImageViewer). Feito com `PanResponder` e `Animated` do React Native, que
 * funcionam no Expo Go nas duas plataformas, sem biblioteca nova.
 */
export function useZoomGesture(options: ZoomGestureOptions) {
  const scale = useRef(new Animated.Value(MIN_ZOOM)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const current = useRef<ZoomTransform>(IDENTITY_TRANSFORM);
  const active = useRef<ActiveGesture | null>(null);
  const lastTapAt = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // O responder é criado uma vez; ele lê sempre as opções mais recentes.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => () => clearTimeout(tapTimer.current), []);

  const responder = useMemo(() => {
    const sizes = () => {
      const { imageSize, containerSize } = latest.current;
      return {
        content: containSize(imageSize, containerSize),
        container: containerSize,
      };
    };

    /** Ponto da tela medido a partir do centro. */
    const fromCenter = (pageX: number, pageY: number): Point => {
      const { containerSize } = latest.current;
      return {
        x: pageX - containerSize.width / 2,
        y: pageY - containerSize.height / 2,
      };
    };

    const twoFingers = (event: GestureResponderEvent) => {
      const [first, second] = event.nativeEvent.touches;
      if (first === undefined || second === undefined) {
        return null;
      }
      return pinchPoints(
        fromCenter(first.pageX, first.pageY),
        fromCenter(second.pageX, second.pageY),
      );
    };

    const apply = (transform: ZoomTransform, isAnimated: boolean) => {
      current.current = transform;
      if (!isAnimated || latest.current.isReducedMotion) {
        scale.setValue(transform.scale);
        translateX.setValue(transform.offset.x);
        translateY.setValue(transform.offset.y);
        return;
      }
      const animateTo = (value: Animated.Value, toValue: number) =>
        Animated.timing(value, {
          toValue,
          duration: motion.duration.normal,
          useNativeDriver: true,
        });
      Animated.parallel([
        animateTo(scale, transform.scale),
        animateTo(translateX, transform.offset.x),
        animateTo(translateY, transform.offset.y),
      ]).start();
    };

    const startPinch = (
      gesture: ActiveGesture,
      event: GestureResponderEvent,
    ) => {
      const points = twoFingers(event);
      if (points === null) {
        return;
      }
      gesture.mode = 'pinch';
      gesture.hadTwoFingers = true;
      gesture.start = current.current;
      gesture.startFocal = points.focal;
      gesture.startDistance = Math.max(1, points.distance);
    };

    const handleTap = (point: Point) => {
      const now = Date.now();
      if (now - lastTapAt.current < DOUBLE_TAP_DELAY_MS) {
        clearTimeout(tapTimer.current);
        lastTapAt.current = 0;
        const { content, container } = sizes();
        apply(
          doubleTapTransform(current.current, point, content, container),
          true,
        );
        return;
      }
      lastTapAt.current = now;
      tapTimer.current = setTimeout(() => {
        lastTapAt.current = 0;
        latest.current.onSingleTap();
      }, DOUBLE_TAP_DELAY_MS);
    };

    const onMove = (
      event: GestureResponderEvent,
      state: PanResponderGestureState,
    ) => {
      const gesture = active.current;
      if (gesture === null) {
        return;
      }
      const { content, container } = sizes();
      if (event.nativeEvent.touches.length >= 2) {
        if (gesture.mode !== 'pinch') {
          startPinch(gesture, event);
        }
        const points = twoFingers(event);
        if (points !== null) {
          apply(
            pinchTransform(
              gesture.start,
              {
                startFocal: gesture.startFocal,
                startDistance: gesture.startDistance,
                focal: points.focal,
                distance: points.distance,
              },
              content,
              container,
            ),
            false,
          );
        }
        return;
      }
      // Sobrou um dedo depois da pinça: espera soltar.
      if (gesture.mode === 'pinch') {
        return;
      }
      if (gesture.start.scale > MIN_ZOOM) {
        apply(
          panTransform(
            gesture.start,
            { x: state.dx, y: state.dy },
            content,
            container,
          ),
          false,
        );
        return;
      }
      const isDraggingDown =
        state.dy > 0 && Math.abs(state.dy) > Math.abs(state.dx);
      if (
        gesture.mode !== 'dismiss' &&
        latest.current.canDismiss &&
        isDraggingDown
      ) {
        gesture.mode = 'dismiss';
      }
      // Já arrastando para fechar, a imagem acompanha o dedo, também para cima.
      if (gesture.mode === 'dismiss') {
        translateY.setValue(Math.max(0, state.dy));
      }
    };

    const onRelease = (
      event: GestureResponderEvent,
      state: PanResponderGestureState,
    ) => {
      const gesture = active.current;
      active.current = null;
      if (gesture === null) {
        return;
      }
      if (gesture.mode === 'dismiss') {
        if (shouldDismiss(state.dy, state.vy)) {
          latest.current.onDismiss();
        } else {
          apply(IDENTITY_TRANSFORM, true);
        }
        return;
      }
      const delta = { x: state.dx, y: state.dy };
      if (
        !gesture.hadTwoFingers &&
        isTap(delta, Date.now() - gesture.startedAt)
      ) {
        handleTap(fromCenter(event.nativeEvent.pageX, event.nativeEvent.pageY));
      }
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: event => {
        const gesture: ActiveGesture = {
          mode: 'pan',
          start: current.current,
          startedAt: Date.now(),
          hadTwoFingers: false,
          startFocal: { x: 0, y: 0 },
          startDistance: 1,
        };
        active.current = gesture;
        if (event.nativeEvent.touches.length >= 2) {
          startPinch(gesture, event);
        }
      },
      onPanResponderMove: onMove,
      onPanResponderRelease: onRelease,
      onPanResponderTerminate: () => {
        const gesture = active.current;
        active.current = null;
        if (gesture?.mode === 'dismiss') {
          apply(IDENTITY_TRANSFORM, true);
        }
      },
      onPanResponderTerminationRequest: () => false,
    });
  }, [scale, translateX, translateY]);

  return {
    panHandlers: responder.panHandlers,
    transform: [{ translateX }, { translateY }, { scale }],
  };
}
