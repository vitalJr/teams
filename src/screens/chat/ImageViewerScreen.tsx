import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Linking,
  StyleSheet,
  View,
} from 'react-native';
import {
  ViewerBottomBar,
  ViewerError,
  ViewerTopBar,
} from '../../components/chat/ImageViewerBars';
import { ZoomableImage } from '../../components/chat/ZoomableImage';
import { media, motion } from '../../components/theme';
import { Snackbar } from '../../components/ui/Snackbar';
import { useBlockingOverlay } from '../../hooks/useBlockingOverlay';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useSaveImage } from '../../hooks/useSaveImage';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import {
  useIsSessionImageDeleted,
  useMessageImage,
} from '../../hooks/useSessionImage';
import { formatDayLabel, formatTime } from '../../lib/dates';
import { usePendingDelivery } from '../../hooks/useOutbox';
import {
  imageViewerAccessibilityLabel,
  imageViewerMetaLine,
  imageViewerSpokenDetails,
  shownAuthor,
  spokenAuthor,
} from '../../lib/image-message';
import { OPEN_SETTINGS_LABEL } from '../../lib/image-save';
import { IMAGE_DELETED_ANNOUNCEMENT } from '../../lib/message-delete';
import type { RootScreenProps } from '../../navigation/types';

/** Foto em tela cheia com zoom (components.md, ImageViewer; FR-ATT-002). */
export function ImageViewerScreen({
  navigation,
  route,
}: RootScreenProps<'ImageViewer'>) {
  const { chatId, messageId, caption, isMine, authorName, createdAt } =
    route.params;
  const image = useMessageImage(chatId, messageId);
  const isDeleted = useIsSessionImageDeleted(chatId, messageId);
  const delivery = usePendingDelivery(messageId);
  const isReducedMotion = useReduceMotion();
  useBlockingOverlay(true);
  const isScreenReaderOn = useScreenReaderEnabled();
  const [areControlsShown, setAreControlsShown] = useState(true);
  // Com leitor de tela, os controles ficam sempre visíveis.
  const isShowingControls = areControlsShown || isScreenReaderOn;
  const controlsOpacity = useControlsFade(isShowingControls, isReducedMotion);
  const imageSave = useSaveImage(image.uri, messageId);
  const [bottomBarHeight, setBottomBarHeight] = useState(0);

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

  // Apagada para todos com a imagem aberta: fecha e avisa (S-MSG-4).
  useEffect(() => {
    if (isDeleted && !hasClosed.current) {
      hasClosed.current = true;
      AccessibilityInfo.announceForAccessibility(IMAGE_DELETED_ANNOUNCEMENT);
      navigation.goBack();
    }
  }, [isDeleted, navigation]);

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
          accessibilityLabel={imageViewerAccessibilityLabel({
            author: spokenAuthor(isMine, authorName),
            time,
            caption,
            isMine,
            delivery,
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
        <ViewerTopBar
          onClose={close}
          onSave={image.uri === undefined ? undefined : imageSave.save}
          isSaving={imageSave.isSaving}
        />
        {image.uri !== undefined && (
          <ViewerBottomBar
            onLayout={event =>
              setBottomBarHeight(event.nativeEvent.layout.height)
            }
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
      {/* Fora das barras: o aviso continua visível com os controles escondidos.
          O Snackbar do app ficaria atrás deste modal no iOS. */}
      {imageSave.notice !== null && (
        <Snackbar
          message={imageSave.notice.message}
          action={
            imageSave.notice.hasSettingsAction
              ? { label: OPEN_SETTINGS_LABEL, onPress: openSettings }
              : undefined
          }
          bottomOffset={bottomBarHeight}
          onDismiss={imageSave.dismiss}
        />
      )}
    </View>
  );
}

function openSettings() {
  Linking.openSettings().catch(error => console.error(error));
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
