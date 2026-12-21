import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, radius, sizes, type ColorTokens } from '../theme';
import { Avatar } from './Avatar';

/** Elemento à esquerda do aviso: o avatar do contato ou o ícone do pedido. */
export type InAppNoticeLeadingKind =
  | { kind: 'avatar'; name: string; uid: string; photo?: string }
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
    return (
      <Avatar
        name={leading.name}
        uid={leading.uid}
        photo={leading.photo}
        size="sm"
      />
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
  });
