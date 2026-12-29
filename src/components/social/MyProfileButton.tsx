import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { myProfileButtonLabel } from '../../lib/posts';
import { social } from '../socialTokens';
import { sizes, stateOpacity, type ColorTokens } from '../theme';
import { Avatar } from '../ui';

type MyProfileButtonProps = {
  uid: string;
  name: string;
  photo?: string;
  /** Depoimentos pendentes: só um ponto (o número fica no badge da aba). */
  pendingCount: number;
  onPress: () => void;
};

/** Avatar 32 "Meu perfil" no cabeçalho de Novidades (design social SOC-04). */
export function MyProfileButton({
  uid,
  name,
  photo,
  pendingCount,
  onPress,
}: MyProfileButtonProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={myProfileButtonLabel(pendingCount)}
      onPress={onPress}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View>
        <Avatar name={name} uid={uid} photo={photo} size="sm" />
        {pendingCount > 0 && <View testID="my-profile-dot" style={styles.dot} />}
      </View>
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    touch: {
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: stateOpacity.pressed },
    dot: {
      position: 'absolute',
      top: -social.avatarDot.borderWidth,
      right: -social.avatarDot.borderWidth,
      width: social.avatarDot.size,
      height: social.avatarDot.size,
      borderRadius: social.avatarDot.size / 2,
      borderWidth: social.avatarDot.borderWidth,
      borderColor: c.surface,
      backgroundColor: c.badge,
    },
  });
