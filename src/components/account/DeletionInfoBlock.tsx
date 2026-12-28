import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import type { IconName } from '../ui';

type DeletionInfoBlockProps = {
  icon: IconName;
  /** Início em negrito (ex.: "Será apagado:"). */
  lead: string;
  text?: string;
  /** Aviso irreversível: ícone e texto em `error`, não só a cor (BR-DSG-004). */
  isWarning?: boolean;
};

/** Um bloco da tela "Excluir conta": ícone no topo + texto (screens.md §16.2). */
export function DeletionInfoBlock({
  icon,
  lead,
  text,
  isWarning = false,
}: DeletionInfoBlockProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const color = isWarning ? colors.error : colors.onSurface;

  return (
    <View style={styles.row} accessible>
      <Ionicons name={icon} size={iconSize.md} color={color} />
      <Text style={[styles.text, { color }]}>
        <Text style={styles.lead}>{lead}</Text>
        {text !== undefined && ` ${text}`}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.ms },
    text: { ...typography.bodySmall, color: c.onSurface, flex: 1 },
    lead: { fontWeight: '700' },
  });
