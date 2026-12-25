import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import type { HistoryEdgeStatus } from '../../lib/message-history';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { Button } from '../ui';

export const HISTORY_ERROR_MESSAGE =
  'Não foi possível carregar mensagens antigas. Tocar para tentar de novo.';

type HistoryEdgeProps = {
  status: HistoryEdgeStatus;
  onRetry: () => void;
  /** Texto do início; no grupo pode ser "Você entrou no grupo" etc. (screens.md §25.2). */
  startLabel?: string;
};

/** Topo do chat: carregando as anteriores, falha com nova tentativa ou "Início da conversa" (FR-HIS-001). */
export function HistoryEdge({
  status,
  onRetry,
  startLabel = 'Início da conversa',
}: HistoryEdgeProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  if (status === 'more') {
    return null;
  }
  return (
    <View style={styles.edge}>
      {status === 'loading' && (
        <ActivityIndicator
          size="small"
          color={colors.primary}
          accessibilityLabel="Carregando mensagens antigas"
        />
      )}
      {status === 'error' && (
        <Button
          variant="text"
          size="sm"
          title={HISTORY_ERROR_MESSAGE}
          onPress={onRetry}
        />
      )}
      {status === 'start' && (
        <Text accessibilityRole="text" style={styles.start}>
          {startLabel}
        </Text>
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    edge: {
      minHeight: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.sm,
    },
    start: { ...typography.caption, color: c.onSurfaceVariant },
  });
