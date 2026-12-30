import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { PHOTO_RETRY_TEXT } from '../../lib/posts';
import { social } from '../socialTokens';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

type AlbumPhotoTileProps = {
  image: string;
  width: number;
  accessibilityLabel: string;
  onOpen: () => void;
};

/**
 * Uma foto do álbum (design social SOC-07): a prévia em 4:3, recortada para
 * preencher, cantos `radius.md`. Se não puder ser exibida, "Tocar para tentar
 * de novo" (§9, como no ATT).
 */
export function AlbumPhotoTile({
  image,
  width,
  accessibilityLabel,
  onOpen,
}: AlbumPhotoTileProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [hasFailed, setHasFailed] = useState(false);
  // Muda a cada nova tentativa, para a imagem ser montada de novo.
  const [attempt, setAttempt] = useState(0);

  const onPress = () => {
    if (hasFailed) {
      setHasFailed(false);
      setAttempt(current => current + 1);
    } else {
      onOpen();
    }
  };

  return (
    <Pressable
      accessibilityRole={hasFailed ? 'button' : 'imagebutton'}
      accessibilityLabel={
        hasFailed ? `${accessibilityLabel}. ${PHOTO_RETRY_TEXT}` : accessibilityLabel
      }
      onPress={onPress}
      style={[styles.frame, { width, height: width / social.album.aspectRatio }]}
    >
      {hasFailed ? (
        <View style={styles.error}>
          <Ionicons name="refresh" size={iconSize.md} color={colors.onSurfaceVariant} />
          <Text style={styles.errorText}>{PHOTO_RETRY_TEXT}</Text>
        </View>
      ) : (
        <Image
          key={attempt}
          source={{ uri: image }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setHasFailed(true)}
        />
      )}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    frame: {
      borderRadius: social.album.radius,
      backgroundColor: c.surfaceVariant,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    image: { width: '100%', height: '100%' },
    error: { alignItems: 'center', gap: spacing.xs, padding: spacing.xs },
    errorText: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
  });
