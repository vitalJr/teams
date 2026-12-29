import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { avatarColorIndex, initials } from '../../lib/avatar';
import {
  avatarColors,
  avatarDeleted,
  avatarText,
  radius,
  sizes,
} from '../theme';
import type { IconName } from './icons';

export type AvatarSize = keyof typeof sizes.avatar;

type AvatarProps = {
  name: string;
  /** uid do usuário (ou id do grupo): define a cor, sempre a mesma (BR-DSG-002). */
  uid: string;
  size?: AvatarSize;
  /**
   * Foto compacta do perfil público (STEP-PRF-02). Só uma data URL JPEG é
   * usada; qualquer outra coisa, ou uma imagem que não decodifica, fica nas
   * iniciais. Quem decide se passa a foto é a tela (BR-PRF-005).
   */
  photo?: string;
  /** Ícone sem nenhuma letra no nome (padrão: pessoa; grupo sem nome: `people-outline`). */
  emptyIcon?: IconName;
  /**
   * Conta excluída (D22): ícone `person` sobre `avatarDeleted`, sem foto nem
   * iniciais. Vence `photo` e `name`.
   */
  isDeleted?: boolean;
  /** `portrait`: quadrado de cantos arredondados, só no topo do perfil social (D-SOC-2). */
  shape?: 'circle' | 'portrait';
};

const PHOTO_PREFIX = 'data:image/jpeg;base64,';

const FONT_SIZES: Record<AvatarSize, number> = {
  xs: 11,
  sm: 13,
  md: 17,
  lg: 26,
  xl: 34,
};

/** Avatar com foto ou iniciais (BR-DSG-001). Decorativo: o nome é lido pelo elemento pai. */
export function Avatar({
  name,
  uid,
  size = 'md',
  photo,
  emptyIcon = 'person',
  isDeleted = false,
  shape = 'circle',
}: AvatarProps) {
  // Guarda a foto que falhou: uma foto nova tenta de novo.
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const shownPhoto =
    !isDeleted &&
    photo !== undefined &&
    photo.startsWith(PHOTO_PREFIX) &&
    photo !== failedPhoto
      ? photo
      : null;
  const diameter = sizes.avatar[size];
  const fontSize = FONT_SIZES[size];
  const letters = isDeleted ? null : initials(name);
  const cornerStyle = shape === 'portrait' ? styles.portrait : undefined;
  const backgroundColor = isDeleted
    ? avatarDeleted
    : avatarColors[avatarColorIndex(uid, avatarColors.length)];

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.circle,
        cornerStyle,
        { width: diameter, height: diameter, backgroundColor },
      ]}
    >
      {letters === null ? (
        <Ionicons
          name={isDeleted ? 'person' : emptyIcon}
          size={fontSize * 1.2}
          color={avatarText}
        />
      ) : (
        // O círculo tem tamanho fixo: a fonte não acompanha a ampliação do sistema.
        <Text maxFontSizeMultiplier={1} style={[styles.text, { fontSize }]}>
          {letters}
        </Text>
      )}
      {/* As iniciais ficam por baixo; a foto as cobre quando decodifica. */}
      {shownPhoto !== null && (
        <Image
          source={{ uri: shownPhoto }}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, styles.photo, cornerStyle]}
          onError={() => setFailedPhoto(shownPhoto)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { color: avatarText, fontWeight: '600' },
  photo: { borderRadius: radius.pill },
  portrait: { borderRadius: radius.lg },
});
