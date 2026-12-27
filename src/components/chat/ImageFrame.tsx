import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import type { BubbleCorners } from '../../lib/bubble-corners';
import type { DeliveryStatus } from '../../lib/delivery-status';
import type { FrameSize } from '../../lib/image-message';
import {
  iconSize,
  maxFontScale,
  media,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import { STATUS_ICON, STATUS_ICON_SIZE } from './BubbleMeta';

export type ImageBubbleState = 'thumbnail' | 'loading' | 'error' | 'loaded';

type ImageFrameProps = {
  thumbnail: string;
  fullImage?: string;
  /** A imagem completa não abriu (anexo corrompido): volta a `error`. */
  onFullImageError: () => void;
  state: ImageBubbleState;
  size: FrameSize;
  corners: BubbleCorners;
  /** Sem legenda: hora (e status) numa pílula sobre a foto. */
  timePill?: { time: string; status?: DeliveryStatus };
};

/**
 * Desfoque da miniatura de 64 px ampliada. Mesmo valor nas duas plataformas;
 * conferir no teste manual se o resultado fica parecido (components.md).
 */
const THUMBNAIL_BLUR_RADIUS = 12;

const SEAL_SIZE = 48;

/**
 * Moldura da imagem no balão, do tamanho gravado na mensagem (BR-ATT-006):
 * a miniatura desfocada com o selo, ou a imagem completa já baixada.
 */
export function ImageFrame({
  thumbnail,
  fullImage,
  onFullImageError,
  state,
  size,
  corners,
  timePill,
}: ImageFrameProps) {
  const styles = useThemedStyles(createStyles);
  const [isThumbnailBroken, setIsThumbnailBroken] = useState(false);
  const isLoaded = state === 'loaded' && fullImage !== undefined;

  let picture = (
    <Image
      source={{ uri: thumbnail }}
      blurRadius={THUMBNAIL_BLUR_RADIUS}
      resizeMode="cover"
      style={StyleSheet.absoluteFill}
      onError={() => setIsThumbnailBroken(true)}
    />
  );
  if (isLoaded) {
    picture = (
      <Image
        source={{ uri: fullImage }}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        onError={onFullImageError}
      />
    );
  } else if (isThumbnailBroken) {
    picture = <View style={[StyleSheet.absoluteFill, styles.neutral]} />;
  }

  return (
    <View style={[styles.frame, size, corners]}>
      {picture}
      {!isLoaded && <Seal state={state} />}
      {timePill !== undefined && <TimePill {...timePill} />}
    </View>
  );
}

/** Selo central: o que um toque vai fazer (abrir, aguardar ou tentar de novo). */
function Seal({ state }: { state: ImageBubbleState }) {
  const styles = useThemedStyles(createStyles);
  let content = (
    <Ionicons
      name="image-outline"
      size={iconSize.md}
      color={media.onBackground}
    />
  );
  if (state === 'loading') {
    content = <ActivityIndicator size="small" color={media.onBackground} />;
  } else if (state === 'error') {
    content = (
      <Ionicons name="refresh" size={iconSize.md} color={media.onBackground} />
    );
  }
  return (
    <View style={styles.sealArea} accessible={false}>
      <View style={styles.seal}>{content}</View>
    </View>
  );
}

function TimePill({ time, status }: { time: string; status?: DeliveryStatus }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.pill} accessible={false}>
      <Text maxFontSizeMultiplier={maxFontScale.fixed} style={styles.pillText}>
        {time}
      </Text>
      {status !== undefined && (
        <Ionicons
          name={STATUS_ICON[status]}
          size={STATUS_ICON_SIZE}
          // ✓✓ lida na cor de destaque também na pílula (screens.md §31.1).
          color={status === 'read' ? colors.readReceipt : media.onBackground}
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    frame: { overflow: 'hidden' },
    neutral: { backgroundColor: c.outlineVariant },
    sealArea: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    seal: {
      width: SEAL_SIZE,
      height: SEAL_SIZE,
      borderRadius: SEAL_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: media.controlScrim,
    },
    pill: {
      position: 'absolute',
      right: spacing.sm,
      bottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xxs,
      paddingVertical: spacing.xxs,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: media.controlScrim,
    },
    pillText: { ...typography.caption, color: media.onBackground },
  });
