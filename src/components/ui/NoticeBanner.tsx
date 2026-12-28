import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Button } from './Button';
import type { IconName } from './icons';

export type NoticeBannerAction = {
  title: string;
  onPress: () => void;
  accessibilityLabel?: string;
  isLoading?: boolean;
  disabled?: boolean;
};

type NoticeBannerProps = {
  icon: IconName;
  title: string;
  message: string;
  /** Até 2 ações `Button text sm`, que quebram linha quando não cabem. */
  actions: NoticeBannerAction[];
};

/**
 * Aviso com título, texto e ações, encostado no cabeçalho (components.md §17,
 * D18). Título e texto são lidos juntos; o texto anuncia quando muda.
 */
export function NoticeBanner({
  icon,
  title,
  message,
  actions,
}: NoticeBannerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.banner}>
      <View style={styles.body}>
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Ionicons
            name={icon}
            size={iconSize.md}
            color={colors.onPrimaryContainer}
          />
        </View>
        <View
          accessible
          accessibilityLabel={`${title}. ${message}`}
          accessibilityLiveRegion="polite"
          style={styles.texts}
        >
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        {actions.map((action, actionIndex) => (
          <Button
            // Pela posição: o título muda (ex.: contagem) sem recriar o botão.
            key={actionIndex}
            title={action.title}
            variant="text"
            size="sm"
            accessibilityLabel={action.accessibilityLabel}
            isLoading={action.isLoading}
            disabled={action.disabled}
            onPress={action.onPress}
          />
        ))}
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    banner: {
      gap: spacing.xs,
      paddingTop: spacing.ms,
      // A área de toque das ações (36 + hitSlop 6) cabe inteira no banner.
      paddingBottom: spacing.sm,
      paddingHorizontal: spacing.md,
      backgroundColor: c.primaryContainer,
    },
    body: { flexDirection: 'row', gap: spacing.ms },
    texts: { flex: 1, gap: spacing.xxs },
    title: { ...typography.labelSmall, color: c.onPrimaryContainer },
    message: { ...typography.bodySmall, color: c.onPrimaryContainer },
    // O rótulo dos botões (que têm padding próprio de `spacing.md`) alinha
    // com o texto, depois do ícone; os botões quebram linha quando não cabem.
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingLeft: iconSize.md + spacing.ms - spacing.md,
    },
  });
