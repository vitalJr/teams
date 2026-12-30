import { StackActions } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  ViewerActionButton,
  ViewerBottomBar,
  ViewerError,
  ViewerTopBar,
} from '../../components/chat/ImageViewerBars';
import { ZoomableImage } from '../../components/chat/ZoomableImage';
import { media } from '../../components/theme';
import { useBlockingOverlay } from '../../hooks/useBlockingOverlay';
import { usePost } from '../../hooks/usePost';
import { usePostPhoto } from '../../hooks/usePostPhoto';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { formatDayLabel, formatTime } from '../../lib/dates';
import {
  imageViewerMetaLine,
  imageViewerSpokenDetails,
} from '../../lib/image-message';
import { SEE_POST_LABEL } from '../../lib/photos';
import { PHOTO_RETRY_TEXT, postPhotoAccessibilityLabel } from '../../lib/posts';
import { forgetPostImages } from '../../modules/social/post-images';
import type { RootScreenProps } from '../../navigation/types';

/**
 * Foto completa de uma postagem em tela cheia (A36, design social §6): o
 * mesmo visualizador do ATT, sem "Salvar". A foto é baixada ao abrir e fica
 * só na memória da sessão. Aberta pelo álbum (SOC-07), o texto vem da
 * postagem, ao vivo, e "Ver postagem" abre a Postagem; a postagem apagada
 * fecha a tela e sai do álbum (§9).
 */
export function PostPhotoViewerScreen({
  navigation,
  route,
}: RootScreenProps<'PostPhotoViewer'>) {
  const { authorUid, postId, authorName, createdAt } = route.params;
  const isFromAlbum = route.params.source === 'album';
  const photo = usePostPhoto(authorUid, postId);
  const albumPost = useAlbumPost(authorUid, postId, isFromAlbum);
  const text =
    route.params.source === 'album' ? albumPost.text : route.params.text;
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
  // Postagem apagada ou acesso perdido com a tela aberta: a foto some (§9).
  const isGone = albumPost.isGone;
  useEffect(() => {
    if (isGone) {
      close();
    }
  });
  // Troca o visualizador pela Postagem: "Voltar" leva ao álbum.
  const openPost = () => {
    if (hasClosed.current) return;
    hasClosed.current = true;
    navigation.dispatch(StackActions.replace('Post', { authorUid, postId }));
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
            action={
              isFromAlbum ? (
                <ViewerActionButton
                  label={SEE_POST_LABEL}
                  icon="newspaper-outline"
                  onPress={openPost}
                />
              ) : undefined
            }
          />
        </View>
      )}
    </View>
  );
}

/**
 * A postagem da foto aberta pelo álbum, ao vivo: o texto da barra e se ela
 * sumiu (apagada, que também sai do álbum e do cache, ou acesso perdido).
 */
function useAlbumPost(authorUid: string, postId: string, isEnabled: boolean) {
  const live = usePost(authorUid, postId, isEnabled);
  const isReady = isEnabled && live.status === 'ready';
  const isDeleted =
    isReady && live.data.access === 'allowed' && live.data.value === null;
  const isDenied = isReady && live.data.access === 'denied';
  useEffect(() => {
    if (isDeleted) {
      forgetPostImages(authorUid, postId);
    }
  }, [isDeleted, authorUid, postId]);
  return {
    text:
      isReady && live.data.access === 'allowed'
        ? (live.data.value?.text ?? '')
        : '',
    isGone: isDeleted || isDenied,
  };
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: media.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
