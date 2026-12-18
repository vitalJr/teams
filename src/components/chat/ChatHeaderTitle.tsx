import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  sizes,
  spacing,
  stateOpacity,
  typography,
  type ColorTokens,
} from '../theme';
import { OPEN_PROFILE_HINT } from '../contacts/ContactActionsSheet';
import { Avatar } from '../ui';

type ChatHeaderTitleProps = {
  name: string;
  uid: string;
  /** Só numa conversa aberta (BR-PRF-005: somente leitura fica nas iniciais). */
  photo?: string;
  /** Abre o Perfil do contato (screens.md §12.1). Sem ele, o título não é tocável. */
  onPress?: () => void;
};

/** Título do chat: avatar + nome em 1 linha (o nome completo vai no rótulo acessível). */
export function ChatHeaderTitle({
  name,
  uid,
  photo,
  onPress,
}: ChatHeaderTitleProps) {
  const styles = useThemedStyles(createStyles);
  const content = (
    <>
      <Avatar name={name} uid={uid} size="sm" photo={photo} />
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
    </>
  );

  if (onPress === undefined) {
    return (
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={name}
        style={styles.container}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityHint={OPEN_PROFILE_HINT}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        styles.pressable,
        pressed && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      flexShrink: 1,
    },
    pressable: { minHeight: sizes.touchTarget },
    pressed: { opacity: stateOpacity.pressed },
    name: { ...typography.title, color: c.onSurface, flexShrink: 1 },
  });
