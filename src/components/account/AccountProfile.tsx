import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { SubscriptionResult } from '../../hooks/useSubscription';
import { useTheme } from '../../hooks/useTheme';
import { sizes, spacing } from '../theme';
import { Button, ErrorState, ProfileHeader } from '../ui';

export type AccountProfileData = { name: string; email: string };

type AccountProfileProps = {
  uid: string;
  profile: SubscriptionResult<AccountProfileData>;
  /** A minha foto, do meu perfil público (STEP-PRF-02). */
  photo?: string;
  onEditProfile: () => void;
};

/** Cabeçalho da aba Conta com nome e e-mail de quem está logado (FR-ACS-005). */
export function AccountProfile({
  uid,
  profile,
  photo,
  onEditProfile,
}: AccountProfileProps) {
  const { colors } = useTheme();

  if (profile.status === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (profile.status === 'error') {
    return (
      <ErrorState
        isScrollable={false}
        message={profile.message}
        onRetry={profile.retry}
      />
    );
  }
  return (
    <ProfileHeader
      name={profile.data.name}
      uid={uid}
      subtitle={profile.data.email}
      photo={photo}
      action={
        <Button
          title="Editar perfil"
          variant="tonal"
          size="sm"
          fullWidth={false}
          onPress={onEditProfile}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  // Mesma altura do avatar com folga, para a tela não pular quando o perfil chega.
  loading: {
    minHeight: sizes.avatar.xl + spacing.xxl * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
