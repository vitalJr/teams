import React, { useState } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useZoomGesture } from '../../hooks/useZoomGesture';
import type { Size } from '../../lib/image-zoom';

type ZoomableImageProps = {
  uri: string;
  accessibilityLabel: string;
  /** Arrastar para baixo em 1× fecha. */
  canDismiss: boolean;
  isReducedMotion: boolean;
  onSingleTap: () => void;
  onDismiss: () => void;
  onError: () => void;
};

/** Imagem em `contain` na tela inteira, com pinça, toque duplo e arrastar. */
export function ZoomableImage({
  uri,
  accessibilityLabel,
  canDismiss,
  isReducedMotion,
  onSingleTap,
  onDismiss,
  onError,
}: ZoomableImageProps) {
  const window = useWindowDimensions();
  const containerSize: Size = { width: window.width, height: window.height };
  // Até a imagem carregar, a área da tela serve de tamanho.
  const [imageSize, setImageSize] = useState<Size>(containerSize);
  const zoom = useZoomGesture({
    imageSize,
    containerSize,
    canDismiss,
    isReducedMotion,
    onSingleTap,
    onDismiss,
  });

  return (
    <View style={StyleSheet.absoluteFill} {...zoom.panHandlers}>
      <Animated.Image
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        source={{ uri }}
        resizeMode="contain"
        style={[StyleSheet.absoluteFill, { transform: zoom.transform }]}
        onLoad={event => {
          const { width, height } = event.nativeEvent.source;
          if (width > 0 && height > 0) {
            setImageSize({ width, height });
          }
        }}
        onError={onError}
      />
    </View>
  );
}
