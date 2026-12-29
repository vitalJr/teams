import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  ViewerBottomBar,
  ViewerError,
  ViewerTopBar,
} from '../../components/chat/ImageViewerBars';
import { ZoomableImage } from '../../components/chat/ZoomableImage';
import { media } from '../../components/theme';
import { useBlockingOverlay } from '../../hooks/useBlockingOverlay';
import { usePostPhoto } from '../../hooks/usePostPhoto';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { formatDayLabel, formatTime } from '../../lib/dates';
import {
  imageViewerMetaLine,
  imageViewerSpokenDetails,
} from '../../lib/image-message';
import { PHOTO_RETRY_TEXT, postPhotoAccessibilityLabel } from '../../lib/posts';
import type { RootScreenProps } from '../../navigation/types';

/**
 * Foto completa de uma postagem em tela cheia (A36, design social §6): o
 * mesmo visualizador do ATT, sem "Salvar". A foto é baixada ao abrir e fica
 * só na memória da sessão.
 */
export function PostPhotoViewerScreen({
  navigation,
  route,
}: RootScreenProps<'PostPhotoViewer'>) {
  const { authorUid, postId, authorName, text, createdAt } = route.params;
  const photo = usePostPhoto(authorUid, postId);
  const isReducedMotion = useReduceMotion();
  useBlockingOverlay(true);
  const isScreenReaderOn = useScreenReaderEnabled();
  const [areControlsShown, setAreControlsShown] = useState(true);
  // Com leitor de tela, os controles ficam sempre visíveis.
  const isShowingControls = areControlsShown || isScreenReaderOn;
  const time = formatTime(createdAt);
  const dayLabel = formatDayLabel(createdAt, Date.now());
  // Fechar pode vir de vários gestos ao mesmo tempo: só o primeiro volta.
  const hasClosed = useRef(false);
  const close = () => {
    if (hasClosed.current) return;
    hasClosed.current = true;
    navigation.goBack();
  };

  let content = (
    <View style={styles.center}>
      <ActivityIndicator color={media.onBackground} size="large" />
    </View>
  );
  if (photo.status === 'error') {
    content = (
      <Pressable
        style={styles.center}
        accessibilityRole="button"
        accessibilityLabel={PHOTO_RETRY_TEXT}
        onPress={photo.retry}
      >
        <ViewerError />
      </Pressable>
    );
  } else if (photo.uri !== undefined) {
    content = (
      <ZoomableImage
        uri={photo.uri}
        accessibilityLabel={postPhotoAccessibilityLabel(authorName)}
        canDismiss={!isScreenReaderOn}
        isReducedMotion={isReducedMotion}
        onSingleTap={() => {
          if (!isScreenReaderOn) {
            setAreControlsShown(isShown => !isShown);
          }
        }}
        onDismiss={close}
        onError={photo.markBroken}
      />
    );
  }

  return (
    <View style={styles.screen} accessibilityViewIsModal onAccessibilityEscape={close}>
      <StatusBar style="light" hidden={!isShowingControls} />
      {content}
      {isShowingControls && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <ViewerTopBar onClose={close} />
          <ViewerBottomBar
            caption={text}
            metaLine={imageViewerMetaLine({ author: authorName, dayLabel, time })}
            spokenDetails={imageViewerSpokenDetails({
              caption: text,
              author: authorName,
              dayLabel,
              time,
            })}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: media.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
