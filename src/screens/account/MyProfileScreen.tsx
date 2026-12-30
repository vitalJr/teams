import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ScrapsCard } from '../../components/social/ScrapsCard';
import { PhotosCard } from '../../components/social/PhotosCard';
import { TestimonialsCard } from '../../components/social/TestimonialsCard';
import { VisitorsCard } from '../../components/social/VisitorsCard';
import { SocialProfileView } from '../../components/social/SocialProfileView';
import type { ColorTokens } from '../../components/theme';
import { Button, ConnectionBanner } from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useMyProfile } from '../../hooks/useMyProfile';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useSocialProfile } from '../../hooks/useSocialProfile';
import { useThemedStyles } from '../../hooks/useTheme';
import type { RootScreenProps } from '../../navigation/types';

/**
 * Meu perfil social (Novidades → "Meu perfil", STEP-SOC-04): como os
 * contatos me veem, com "Editar perfil" no lugar de "Enviar mensagem".
 */
export function MyProfileScreen({ navigation }: RootScreenProps<'MyProfile'>) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const isOffline = useIsOffline();
  const myProfile = useMyProfile();
  const myPublicProfile = usePublicProfiles([uid]).get(uid);
  const socialProfile = useSocialProfile(uid);
  const openEditProfile = () => navigation.navigate('EditProfile');
  const name =
    myPublicProfile?.name ??
    (myProfile.status === 'ready' ? myProfile.data.name : '');

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      <SocialProfileView
        socialProfile={socialProfile}
        name={name}
        uid={uid}
        photo={myPublicProfile?.photo}
        isOwn
        onFill={openEditProfile}
        sections={
          <>
            <VisitorsCard />
            <ScrapsCard ownerUid={uid} ownerName={name} isOwn />
            <TestimonialsCard ownerUid={uid} ownerName={name} isOwn />
            <PhotosCard ownerUid={uid} ownerName={name} />
          </>
        }
        action={
          <Button
            title="Editar perfil"
            icon="create-outline"
            variant="outline"
            size="sm"
            onPress={openEditProfile}
          />
        }
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
