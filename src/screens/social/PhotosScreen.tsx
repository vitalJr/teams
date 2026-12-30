import React, { useLayoutEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { AccessNote } from '../../components/social/AccessNote';
import { AlbumPhotoTile } from '../../components/social/AlbumPhotoTile';
import { RETRY_LABEL } from '../../components/social/SectionCard';
import { social } from '../../components/socialTokens';
import { sizes, spacing, type ColorTokens } from '../../components/theme';
import {
  ConnectionBanner,
  EmptyState,
  ErrorState,
  InlineMessage,
  SkeletonList,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useNow } from '../../hooks/useNow';
import { useBecameTrueWhileOpen } from '../../hooks/useBecameTrueWhileOpen';
import { useOpenAlbumPhoto } from '../../hooks/useOpenAlbumPhoto';
import { useOwnerAccess } from '../../hooks/useOwnerAccess';
import { usePhotoAlbum } from '../../hooks/usePhotoAlbum';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { formatSocialDate } from '../../lib/dates';
import { ACCOUNT_DELETED_MESSAGE } from '../../lib/deleted-users';
import {
  albumPhotoAccessibilityLabel,
  albumTileWidth,
  albumTitle,
  NO_PHOTOS_TITLE,
} from '../../lib/photos';
import type { RootScreenProps } from '../../navigation/types';

/**
 * "Fotos de {nome}" / "Minhas fotos" (FR-SOC-013, BR-SOC-009, design social
 * SOC-07): grade de 2 colunas 4:3, mais nova primeiro, 12 por vez ao chegar
 * no fim. Perda de acesso mostra o mesmo estado do perfil (FR-SOC-002).
 */
export function PhotosScreen({ navigation, route }: RootScreenProps<'Photos'>) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const { ownerUid, name: openedWith } = route.params;
  const isOwn = ownerUid === uid;
  const isOffline = useIsOffline();
  const {
    isOwnerDeleted,
    wasOwnerDeletedWhileOpen,
    isFormerContact,
    wasRemovedWhileOpen,
  } = useOwnerAccess(ownerUid, isOwn);
  const ownerName = usePublicProfiles([ownerUid]).get(ownerUid)?.name ?? openedWith;

  useLayoutEffect(() => {
    navigation.setOptions({ title: albumTitle(ownerName, isOwn) });
  }, [navigation, isOwn, ownerName]);

  let body: React.ReactNode;
  if (isOwnerDeleted) {
    body = (
      <AccessNote
        icon="person-outline"
        message={ACCOUNT_DELETED_MESSAGE}
        isAnnounced={wasOwnerDeletedWhileOpen}
      />
    );
  } else if (isFormerContact) {
    body = (
      <AccessNote
        icon="person-remove-outline"
        message={NOT_CONTACTS_MESSAGE}
        isAnnounced={wasRemovedWhileOpen}
      />
    );
  } else {
    body = <PhotoGrid ownerUid={ownerUid} ownerName={ownerName} />;
  }

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {body}
    </View>
  );
}

function PhotoGrid({ ownerUid, ownerName }: { ownerUid: string; ownerName: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { view, loadMore } = usePhotoAlbum(ownerUid);
  const wasDeniedWhileOpen = useBecameTrueWhileOpen(
    view.status === 'loading' ? undefined : view.status === 'denied',
  );
  const openPhoto = useOpenAlbumPhoto(ownerName);
  const now = useNow();
  const { width: windowWidth } = useWindowDimensions();
  const tileWidth = albumTileWidth(
    Math.min(windowWidth, sizes.formMaxWidth) - spacing.md * 2,
    social.album.columns,
    social.album.gap,
  );

  if (view.status === 'loading') {
    return <SkeletonList />;
  }
  if (view.status === 'error') {
    return <ErrorState message={view.message} onRetry={view.retry} />;
  }
  if (view.status === 'denied') {
    return (
      <AccessNote
        icon="person-remove-outline"
        message={NOT_CONTACTS_MESSAGE}
        isAnnounced={wasDeniedWhileOpen}
      />
    );
  }
  if (view.photos.length === 0) {
    return <EmptyState icon="images-outline" title={NO_PHOTOS_TITLE} />;
  }

  return (
    <FlatList
      data={view.photos}
      keyExtractor={photo => photo.id}
      numColumns={social.album.columns}
      style={styles.list}
      contentContainerStyle={styles.content}
      columnWrapperStyle={styles.row}
      onEndReached={() => {
        loadMore().catch(error => console.error(error));
      }}
      onEndReachedThreshold={0.5}
      renderItem={({ item: photo }) => (
        <AlbumPhotoTile
          image={photo.image}
          width={tileWidth}
          accessibilityLabel={albumPhotoAccessibilityLabel(
            ownerName,
            formatSocialDate(photo.createdAt, now),
          )}
          onOpen={() => openPhoto(photo)}
        />
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          {view.isLoadingMore && <ActivityIndicator color={colors.onSurfaceVariant} />}
          {view.loadMoreError !== null && (
            <InlineMessage
              tone="error"
              message={view.loadMoreError}
              action={{
                label: RETRY_LABEL,
                onPress: () => {
                  loadMore().catch(error => console.error(error));
                },
              }}
            />
          )}
        </View>
      }
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.surface },
    list: { flex: 1 },
    // Tablet: coluna centralizada, como as outras telas do perfil.
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      gap: social.album.gap,
      padding: spacing.md,
    },
    row: { gap: social.album.gap },
    footer: { paddingVertical: spacing.sm },
  });
