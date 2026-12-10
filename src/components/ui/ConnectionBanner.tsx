import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  motion,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

type ConnectionBannerProps = { isVisible: boolean };

const [x1, y1, x2, y2] = motion.easing.standard;

/** Faixa "Sem conexão", abaixo do cabeçalho; entra e sai animando a altura (D14). */
export function ConnectionBanner({ isVisible }: ConnectionBannerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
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
      style={[styles.container, { height }]}
      importantForAccessibility={isVisible ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!isVisible}
    >
      <View
        accessible
        accessibilityLiveRegion="polite"
        onLayout={event => setContentHeight(event.nativeEvent.layout.height)}
        style={styles.content}
      >
        <Ionicons
          name="cloud-offline-outline"
          size={iconSize.md}
          color={colors.onWarningContainer}
        />
        <Text style={styles.text}>Sem conexão. Tentando reconectar…</Text>
      </View>
    </Animated.View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { overflow: 'hidden', backgroundColor: c.warningContainer },
    // Absoluto: mede a altura natural mesmo com o contêiner fechado.
    content: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    text: { ...typography.bodySmall, color: c.onWarningContainer, flex: 1 },
  });
