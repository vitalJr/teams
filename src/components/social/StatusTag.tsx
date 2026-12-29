import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { radius, spacing, typography, type ColorTokens } from '../theme';

type StatusTagProps = {
  label: string;
  /** `info`: item que entrou ao vivo ("Novo"); `warning`: pendente (SOC-03). */
  tone: 'info' | 'warning';
};

/** Etiqueta curta ao lado da data (design social §6): texto, nunca só cor. */
export function StatusTag({ label, tone }: StatusTagProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.tag, tone === 'warning' ? styles.warning : styles.info]}>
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
