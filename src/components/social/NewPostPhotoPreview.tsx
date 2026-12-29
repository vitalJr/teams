import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { postPhotoHeight, REMOVE_PHOTO_LABEL } from '../../lib/posts';
import type { PickedImage } from '../../modules/profile/photo-picker';
import { social } from '../socialTokens';
import { radius, spacing, type ColorTokens } from '../theme';
import { IconButton } from '../ui';

export const NEW_POST_PHOTO_LABEL = 'Foto escolhida para a postagem';

type NewPostPhotoPreviewProps = {
  photo: PickedImage;
  onRemove: () => void;
  disabled?: boolean;
};

/** Foto escolhida na Nova postagem, com "Remover foto" (design social SOC-04). */
export function NewPostPhotoPreview({
  photo,
  onRemove,
  disabled = false,
}: NewPostPhotoPreviewProps) {
  const styles = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);
  const height = postPhotoHeight(photo, width, social.postPhoto.maxHeight);

  return (
    <View
      style={styles.frame}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      <Image
        source={{ uri: photo.uri }}
        resizeMode="cover"
        accessibilityLabel={NEW_POST_PHOTO_LABEL}
        accessibilityIgnoresInvertColors
        style={[styles.image, { height }]}
      />
      <View style={styles.remove}>
        <IconButton
          icon="close"
          label={REMOVE_PHOTO_LABEL}
          variant="filled"
          size="sm"
          disabled={disabled}
          onPress={onRemove}
        />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    frame: {
      borderRadius: social.postPhoto.radius,
      overflow: 'hidden',
      backgroundColor: c.surfaceVariant,
    },
    image: { width: '100%', borderRadius: radius.md },
    remove: { position: 'absolute', top: spacing.xs, right: spacing.xs },
  });
