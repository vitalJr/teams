import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar } from '../ui';

/** `photo`: só numa conversa aberta (BR-PRF-005: somente leitura fica nas iniciais). */
type ChatHeaderTitleProps = { name: string; uid: string; photo?: string };

/** Título do chat: avatar + nome em 1 linha (o nome completo vai no rótulo acessível). */
export function ChatHeaderTitle({ name, uid, photo }: ChatHeaderTitleProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={name}
      style={styles.container}
    >
      <Avatar name={name} uid={uid} size="sm" photo={photo} />
      <Text numberOfLines={1} style={styles.name}>
        {name}
      </Text>
    </View>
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
    name: { ...typography.title, color: c.onSurface, flexShrink: 1 },
  });
