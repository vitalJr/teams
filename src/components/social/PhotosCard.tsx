import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNow } from '../../hooks/useNow';
import { useOpenAlbumPhoto } from '../../hooks/useOpenAlbumPhoto';
import { usePhotoAlbum } from '../../hooks/usePhotoAlbum';
import { useThemedStyles } from '../../hooks/useTheme';
import { formatSocialDate } from '../../lib/dates';
import {
  albumPhotoAccessibilityLabel,
  albumTileWidth,
  NO_PHOTOS_TEXT,
  PHOTOS_CARD_TITLE,
  SEE_ALL_PHOTOS_LABEL,
} from '../../lib/photos';
import { social } from '../socialTokens';
import { spacing, typography, type ColorTokens } from '../theme';
import { Button, InlineMessage } from '../ui';
import { AlbumPhotoTile } from './AlbumPhotoTile';
import { RETRY_LABEL, SectionCard } from './SectionCard';

type PhotosCardProps = {
  ownerUid: string;
  ownerName: string;
};

/**
 * Cartão "Fotos" do perfil (design social SOC-07, FR-SOC-013): as 6 fotos
 * mais recentes em 3 colunas e "Ver todas"; o toque abre o visualizador com
 * "Ver postagem". Vazio: "Nenhuma foto ainda.".
 */
export function PhotosCard({ ownerUid, ownerName }: PhotosCardProps) {
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const { view } = usePhotoAlbum(ownerUid);
  const now = useNow();
  const openPhoto = useOpenAlbumPhoto(ownerName);
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = albumTileWidth(
    gridWidth,
    social.album.previewColumns,
    social.album.gap,
  );

  // Negado: o perfil inteiro troca de estado pelas outras escutas.
  if (view.status === 'loading' || view.status === 'denied') {
    return null;
  }
  const preview =
    view.status === 'ready' ? view.photos.slice(0, social.album.previewCount) : [];

  let body: React.ReactNode;
  if (view.status === 'error') {
    body = (
      <InlineMessage
        tone="error"
        message={view.message}
        action={{ label: RETRY_LABEL, onPress: view.retry }}
      />
    );
  } else if (preview.length === 0) {
    body = <Text style={styles.empty}>{NO_PHOTOS_TEXT}</Text>;
  } else {
    body = (
      <>
        <View
          style={styles.grid}
          onLayout={event => setGridWidth(event.nativeEvent.layout.width)}
        >
          {tileWidth > 0 &&
            preview.map(photo => (
              <AlbumPhotoTile
                key={photo.id}
                image={photo.image}
                width={tileWidth}
                accessibilityLabel={albumPhotoAccessibilityLabel(
                  ownerName,
                  formatSocialDate(photo.createdAt, now),
                )}
                onOpen={() => openPhoto(photo)}
              />
            ))}
        </View>
        <View style={styles.actions}>
          <Button
            title={SEE_ALL_PHOTOS_LABEL}
            variant="text"
            size="sm"
            onPress={() => navigation.navigate('Photos', { ownerUid, name: ownerName })}
          />
        </View>
      </>
    );
  }

  return (
    <SectionCard icon="images-outline" title={PHOTOS_CARD_TITLE}>
      {body}
    </SectionCard>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    empty: { ...typography.bodySmall, color: c.onSurfaceVariant },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: social.album.gap },
    // "Ver todas" à direita, como em Recados e Depoimentos (R-SOC-9).
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.sm,
    },
  });
