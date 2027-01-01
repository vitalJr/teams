import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  maxFontScale,
  radius,
  sizes,
  type ColorTokens,
} from '../theme';
import { Avatar } from './Avatar';

/** Elemento à esquerda do aviso: o avatar do contato ou o ícone do pedido. */
export type InAppNoticeLeadingKind =
  | {
      kind: 'avatar';
      name: string;
      uid: string;
      photo?: string;
      /** Selo "@" de 16 no canto inferior direito: aviso de menção (STEP-MEN-02). */
      seal?: 'mention';
    }
  | { kind: 'icon'; icon: 'person-add-outline' | 'people-outline' };

/** Avatar `sm` ou círculo de 32 com o ícone (components.md, InAppNotice). Decorativo. */
export function InAppNoticeLeading({
  leading,
}: {
  leading: InAppNoticeLeadingKind;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  if (leading.kind === 'avatar') {
    const avatar = (
      <Avatar
        name={leading.name}
        uid={leading.uid}
        photo={leading.photo}
        size="sm"
      />
    );
    if (leading.seal !== 'mention') {
      return avatar;
    }
    return (
      <View>
        {avatar}
        <View testID="mention-seal" style={styles.seal}>
          <Text style={styles.sealText} maxFontSizeMultiplier={maxFontScale.fixed}>
            @
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.iconCircle}>
      <Ionicons
        name={leading.icon}
        size={iconSize.md}
        color={colors.onPrimaryContainer}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    iconCircle: {
      width: sizes.avatar.sm,
      height: sizes.avatar.sm,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryContainer,
    },
    seal: {
      position: 'absolute',
      right: -SEAL_OFFSET,
      bottom: -SEAL_OFFSET,
      width: SEAL_SIZE,
      height: SEAL_SIZE,
      borderRadius: radius.pill,
      borderWidth: SEAL_BORDER,
      borderColor: c.surfaceRaised,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealText: {
      fontSize: SEAL_ICON_SIZE,
      lineHeight: SEAL_ICON_SIZE,
      fontWeight: '700',
      color: c.onPrimary,
    },
  });

/** Selo da faixa de menção (tokens fase 6, `noticeMentionSeal`). */
const SEAL_SIZE = 16;
const SEAL_ICON_SIZE = 12;
const SEAL_BORDER = 2;
const SEAL_OFFSET = 2;
