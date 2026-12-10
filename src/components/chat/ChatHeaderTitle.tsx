import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { Avatar } from '../ui';

type ChatHeaderTitleProps = { name: string; uid: string };

/** Título do chat: avatar + nome em 1 linha (o nome completo vai no rótulo acessível). */
export function ChatHeaderTitle({ name, uid }: ChatHeaderTitleProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={name}
      style={styles.container}
    >
      <Avatar name={name} uid={uid} size="sm" />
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
