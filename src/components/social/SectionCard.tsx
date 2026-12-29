import Ionicons from '@expo/vector-icons/Ionicons';
import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { social } from '../socialTokens';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import type { IconName } from '../ui';

/** "Tentar de novo" do erro dentro de um cartão de seção. */
export const RETRY_LABEL = 'Tentar de novo';

type SectionCardProps = {
  icon: IconName;
  /** Sem título, só o ícone fica no topo (ex.: cartão vazio do meu perfil). */
  title?: string;
  /** Ao lado do título (ex.: `StatusTag` "2 pendentes" em Depoimentos). */
  extra?: ReactNode;
  children: ReactNode;
};

/** Cartão de seção do perfil social: ícone, título e corpo (design social §6, D-SOC-1). */
export function SectionCard({ icon, title, extra, children }: SectionCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={icon}
            size={iconSize.md}
            color={colors.onPrimaryContainer}
          />
        </View>
        {title !== undefined && (
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        )}
        {extra}
      </View>
      {children}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    card: {
      marginHorizontal: social.card.marginHorizontal,
      paddingHorizontal: social.card.paddingHorizontal,
      paddingBottom: spacing.md,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
      gap: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      minHeight: social.card.headerMinHeight,
      paddingTop: spacing.sm,
    },
    iconCircle: {
      width: social.card.headerIcon,
      height: social.card.headerIcon,
      borderRadius: social.card.headerIcon / 2,
      backgroundColor: c.primaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { ...typography.title, color: c.onSurface, flexShrink: 1 },
  });
