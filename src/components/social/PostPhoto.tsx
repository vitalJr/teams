import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePostPreview } from '../../hooks/usePostPreview';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  PHOTO_RETRY_TEXT,
  postPhotoHeight,
  type PostPhotoSize,
} from '../../lib/posts';
import { social } from '../socialTokens';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

type PostPhotoProps = {
  authorUid: string;
  postId: string;
  size: PostPhotoSize;
  accessibilityLabel: string;
  /** Toque na prévia carregada: abre a foto completa (A36). */
  onOpen: () => void;
};

/**
 * Foto da postagem (`PostPhoto`, design social §6): a prévia na largura do
 * cartão, proporção original até 320 de altura; carregando, ou erro com
 * "Tocar para tentar de novo" (como no ATT).
 */
export function PostPhoto({
  authorUid,
  postId,
  size,
  accessibilityLabel,
  onOpen,
}: PostPhotoProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { state, retry } = usePostPreview(authorUid, postId);
  const [width, setWidth] = useState(0);
  const [hasRenderFailed, setHasRenderFailed] = useState(false);
  const height = postPhotoHeight(size, width, social.postPhoto.maxHeight);
  const isError = state.status === 'error' || hasRenderFailed;

  const onPress = () => {
    if (isError) {
      setHasRenderFailed(false);
      retry();
    } else if (state.status === 'loaded') {
      onOpen();
    }
  };

  return (
    <Pressable
      accessibilityRole={isError ? 'button' : 'imagebutton'}
      accessibilityLabel={isError ? `${accessibilityLabel}. ${PHOTO_RETRY_TEXT}` : accessibilityLabel}
      onPress={onPress}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.frame, { height }]}
    >
      {state.status === 'loaded' && !hasRenderFailed && (
        <Image
          source={{ uri: state.uri }}
          style={styles.image}
          resizeMode="contain"
          onError={() => setHasRenderFailed(true)}
        />
      )}
      {state.status === 'loading' && (
        <ActivityIndicator color={colors.onSurfaceVariant} />
      )}
      {isError && (
        <View style={styles.error}>
          <Ionicons
            name="refresh"
            size={iconSize.lg}
            color={colors.onSurfaceVariant}
          />
          <Text style={styles.errorText}>{PHOTO_RETRY_TEXT}</Text>
        </View>
      )}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    frame: {
      width: '100%',
      borderRadius: social.postPhoto.radius,
      backgroundColor: c.surfaceVariant,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    image: { width: '100%', height: '100%' },
    error: { alignItems: 'center', gap: spacing.xs },
    errorText: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
