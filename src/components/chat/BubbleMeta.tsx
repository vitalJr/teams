import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import type { DeliveryStatus } from '../../lib/delivery-status';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

export const STATUS_ICON = {
  sending: 'time-outline',
  sent: 'checkmark',
  failed: 'alert-circle-outline',
} as const;

export const STATUS_ICON_SIZE = iconSize.sm - 2;

type BubbleMetaProps = {
  time: string;
  isMine: boolean;
  status?: DeliveryStatus;
};

/** Hora e, nas minhas, o ícone de status, no canto de baixo do balão. */
export function BubbleMeta({ time, isMine, status }: BubbleMetaProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.meta}>
      <Text style={[styles.time, isMine ? styles.timeMine : styles.timeTheirs]}>
        {time}
      </Text>
      {status !== undefined && (
        <Ionicons
          name={STATUS_ICON[status]}
          size={STATUS_ICON_SIZE}
          color={isMine ? colors.onBubbleMineMuted : colors.onBubbleTheirsMuted}
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-end',
      gap: spacing.xxs,
      marginTop: 2,
    },
    time: { ...typography.caption },
    timeMine: { color: c.onBubbleMineMuted },
    timeTheirs: { color: c.onBubbleTheirsMuted },
  });
