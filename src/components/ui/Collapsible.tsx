import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { motion } from '../theme';

type CollapsibleProps = {
  isVisible: boolean;
  /** Estilo do contêiner que anima (ex.: a cor de fundo da faixa). */
  style?: ViewStyle;
  children: ReactNode;
};

const [x1, y1, x2, y2] = motion.easing.standard;

/**
 * Faixa que entra e sai animando a altura e empurra o conteúdo abaixo (D14).
 * Com "Reduzir movimento", aparece e some na hora.
 */
export function Collapsible({ isVisible, style, children }: CollapsibleProps) {
  const isReduceMotion = useReduceMotion();
  const [contentHeight, setContentHeight] = useState(0);
  const progress = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  useEffect(() => {
    const toValue = isVisible ? 1 : 0;
    if (isReduceMotion) {
      progress.setValue(toValue);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue,
      duration: motion.duration.normal,
      easing: Easing.bezier(x1 ?? 0, y1 ?? 0, x2 ?? 1, y2 ?? 1),
      useNativeDriver: false, // altura não roda no driver nativo
    });
    animation.start();
    return () => animation.stop();
  }, [isVisible, isReduceMotion, progress]);

  const height = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, contentHeight],
  });

  return (
    <Animated.View
      style={[styles.container, style, { height }]}
      importantForAccessibility={isVisible ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!isVisible}
    >
      <View
        style={styles.content}
        onLayout={event => setContentHeight(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  // Absoluto: mede a altura natural mesmo com o contêiner fechado.
  content: { position: 'absolute', top: 0, left: 0, right: 0 },
});
