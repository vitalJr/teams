import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import {
  ViewerBottomBar,
  ViewerError,
  ViewerTopBar,
} from '../../components/chat/ImageViewerBars';
import { ZoomableImage } from '../../components/chat/ZoomableImage';
import { media, motion } from '../../components/theme';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { useMessageImage } from '../../hooks/useSessionImage';
import { formatDayLabel, formatTime } from '../../lib/dates';
import {
  imageAccessibilityLabel,
  imageViewerMetaLine,
  imageViewerSpokenDetails,
  shownAuthor,
  spokenAuthor,
} from '../../lib/image-message';
import type { RootScreenProps } from '../../navigation/types';

/** Foto em tela cheia com zoom (components.md, ImageViewer; FR-ATT-002). */
export function ImageViewerScreen({
  navigation,
  route,
}: RootScreenProps<'ImageViewer'>) {
  const { chatId, messageId, caption, isMine, authorName, createdAt } =
    route.params;
  const image = useMessageImage(chatId, messageId);
  const isReducedMotion = useReduceMotion();
  const isScreenReaderOn = useScreenReaderEnabled();
  const [areControlsShown, setAreControlsShown] = useState(true);
  // Com leitor de tela, os controles ficam sempre visíveis.
  const isShowingControls = areControlsShown || isScreenReaderOn;
  const controlsOpacity = useControlsFade(isShowingControls, isReducedMotion);

  const time = formatTime(createdAt);
  const dayLabel = formatDayLabel(createdAt, Date.now());
  const author = shownAuthor(isMine, authorName);
  // Fechar pode vir de vários gestos durante o fade: só o primeiro volta.
  const hasClosed = useRef(false);
  const close = () => {
    if (hasClosed.current) {
      return;
    }
    hasClosed.current = true;
    navigation.goBack();
  };

  return (
    <View
      style={styles.screen}
      accessibilityViewIsModal
      onAccessibilityEscape={close}
    >
      <StatusBar style="light" hidden={!isShowingControls} />
      {image.uri === undefined ? (
        <ViewerError />
      ) : (
        <ZoomableImage
          uri={image.uri}
          accessibilityLabel={imageAccessibilityLabel({
            author: spokenAuthor(isMine, authorName),
            time,
            caption,
            status: isMine ? 'sent' : undefined,
          })}
          canDismiss={!isScreenReaderOn}
          isReducedMotion={isReducedMotion}
          onSingleTap={() => {
            if (!isScreenReaderOn) {
              setAreControlsShown(isShown => !isShown);
            }
          }}
          onDismiss={close}
          onError={image.markBroken}
        />
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: controlsOpacity }]}
        pointerEvents={isShowingControls ? 'box-none' : 'none'}
      >
        <ViewerTopBar onClose={close} />
        {image.uri !== undefined && (
          <ViewerBottomBar
            caption={caption}
            metaLine={imageViewerMetaLine({ author, dayLabel, time })}
            spokenDetails={imageViewerSpokenDetails({
              caption,
              author,
              dayLabel,
              time,
            })}
          />
        )}
      </Animated.View>
    </View>
  );
}

/** Opacidade das barras: fade rápido, sem animação com "Reduzir movimento". */
function useControlsFade(isVisible: boolean, isReducedMotion: boolean) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const target = isVisible ? 1 : 0;
    if (isReducedMotion) {
      opacity.setValue(target);
      return undefined;
    }
    const animation = Animated.timing(opacity, {
      toValue: target,
      duration: motion.duration.fast,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [opacity, isVisible, isReducedMotion]);
  return opacity;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: media.background },
});
