import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, radius, spacing, typography, type ColorTokens } from '../theme';
import type { IconName } from '../ui';

type StatusTagProps = {
  label: string;
  /** `info`: item que entrou ao vivo ("Novo"); `warning`: pendente (SOC-03). */
  tone: 'info' | 'warning';
  /** Ícone antes do texto (ex.: `time-outline` em "Aguardando aprovação"). */
  icon?: IconName;
};

/** Etiqueta curta ao lado da data (design social §6): texto, nunca só cor. */
export function StatusTag({ label, tone, icon }: StatusTagProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={[styles.tag, tone === 'warning' ? styles.warning : styles.info]}>
      {icon !== undefined && (
        <Ionicons
          name={icon}
          size={iconSize.sm}
          color={
            tone === 'warning'
              ? colors.onWarningContainer
              : colors.onPrimaryContainer
          }
        />
      )}
      <Text
        style={[
          styles.text,
          tone === 'warning' ? styles.warningText : styles.infoText,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderRadius: radius.pill,
    },
    info: { backgroundColor: c.primaryContainer },
    warning: { backgroundColor: c.warningContainer },
    text: { ...typography.caption, fontWeight: '600' },
    infoText: { color: c.onPrimaryContainer },
    warningText: { color: c.onWarningContainer },
  });
