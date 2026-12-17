import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Collapsible } from './Collapsible';

type ConnectionBannerProps = { isVisible: boolean };

/** Faixa "Sem conexão", abaixo do cabeçalho; entra e sai animando a altura (D14). */
export function ConnectionBanner({ isVisible }: ConnectionBannerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <Collapsible isVisible={isVisible} style={styles.container}>
      <View accessible accessibilityLiveRegion="polite" style={styles.content}>
        <Ionicons
          name="cloud-offline-outline"
          size={iconSize.md}
          color={colors.onWarningContainer}
        />
        <Text style={styles.text}>Sem conexão. Tentando reconectar…</Text>
      </View>
    </Collapsible>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { backgroundColor: c.warningContainer },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    text: { ...typography.bodySmall, color: c.onWarningContainer, flex: 1 },
  });
