import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { avatarColorIndex, initials } from '../../lib/avatar';
import { avatarColors, avatarText, radius, sizes } from '../theme';

export type AvatarSize = keyof typeof sizes.avatar;

type AvatarProps = {
  name: string;
  /** uid do usuário (ou id do grupo): define a cor, sempre a mesma (BR-DSG-002). */
  uid: string;
  size?: AvatarSize;
};

const FONT_SIZES: Record<AvatarSize, number> = {
  xs: 11,
  sm: 13,
  md: 17,
  lg: 26,
  xl: 34,
};

/** Avatar de iniciais (BR-DSG-001). Decorativo: o nome é lido pelo elemento pai. */
export function Avatar({ name, uid, size = 'md' }: AvatarProps) {
  const diameter = sizes.avatar[size];
  const fontSize = FONT_SIZES[size];
  const letters = initials(name);
  const backgroundColor =
    avatarColors[avatarColorIndex(uid, avatarColors.length)];

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circle,
        { width: diameter, height: diameter, backgroundColor },
      ]}
    >
      {letters === null ? (
        <Ionicons name="person" size={fontSize * 1.2} color={avatarText} />
      ) : (
        // O círculo tem tamanho fixo: a fonte não acompanha a ampliação do sistema.
        <Text maxFontSizeMultiplier={1} style={[styles.text, { fontSize }]}>
          {letters}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: avatarText, fontWeight: '600' },
});
