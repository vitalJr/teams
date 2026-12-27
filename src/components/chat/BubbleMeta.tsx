import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import type { DeliveryStatus } from '../../lib/delivery-status';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';

export const STATUS_ICON = {
  sending: 'time-outline',
  sent: 'checkmark',
  read: 'checkmark-done',
  failed: 'alert-circle-outline',
} as const;

export const STATUS_ICON_SIZE = iconSize.sm - 2;

export const EDITED_LABEL = '(editada)';

type BubbleMetaProps = {
  time: string;
  isMine: boolean;
  status?: DeliveryStatus;
  /** Editada (W14): "(editada)" antes da hora, para todos (screens.md §24.2). */
  isEdited?: boolean;
};

/** Hora e, nas minhas, o ícone de status, no canto de baixo do balão. */
export function BubbleMeta({
  time,
  isMine,
  status,
  isEdited = false,
}: BubbleMetaProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={styles.meta}>
      <Text style={[styles.time, isMine ? styles.timeMine : styles.timeTheirs]}>
        {isEdited ? `${EDITED_LABEL} ${time}` : time}
      </Text>
      {status !== undefined && (
        <Ionicons
          name={STATUS_ICON[status]}
          size={STATUS_ICON_SIZE}
          color={statusIconColor(status, isMine, colors)}
        />
      )}
    </View>
  );
}

/** ✓✓ lida na cor de destaque; os outros estados na cor da hora (D57). */
export function statusIconColor(
  status: DeliveryStatus,
  isMine: boolean,
  colors: Pick<
    ColorTokens,
    'readReceipt' | 'onBubbleMineMuted' | 'onBubbleTheirsMuted'
  >,
): string {
  if (status === 'read') {
    return colors.readReceipt;
  }
  return isMine ? colors.onBubbleMineMuted : colors.onBubbleTheirsMuted;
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
