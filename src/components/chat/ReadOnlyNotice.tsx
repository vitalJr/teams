import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Button, type IconName } from '../ui';

export type ReadOnlyNoticeAction = {
  label: string;
  onPress: () => void;
  /** Rótulo lido quando o texto visível não basta (ex.: "Enviar pedido para Ana"). */
  accessibilityLabel?: string;
  isLoading?: boolean;
};

export type ReadOnlyNoticeStatus = { icon: IconName; label: string };

type ReadOnlyNoticeProps = {
  icon: IconName;
  message: string;
  /** Botão `text sm` opcional (ex.: "Enviar pedido"). Não usar junto com `status`. */
  action?: ReadOnlyNoticeAction;
  /** Status sem toque (ex.: "Pedido enviado", STEP-CON-03). */
  status?: ReadOnlyNoticeStatus;
  /** `false` na primeira resolução do aviso: só as mudanças seguintes são anunciadas (screens.md §22.2). */
  announcesChanges?: boolean;
};

/** Aviso no lugar do campo de mensagem numa conversa somente leitura (components.md §17). */
export function ReadOnlyNotice({
  icon,
  message,
  action,
  status,
  announcesChanges = true,
}: ReadOnlyNoticeProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityLiveRegion={announcesChanges ? 'polite' : 'none'}
      // Com status (sem botão), o aviso inteiro é lido de uma vez.
      accessible={status !== undefined}
      accessibilityLabel={
        status !== undefined ? `${message} ${status.label}.` : undefined
      }
      style={[styles.notice, { paddingBottom: spacing.ms + insets.bottom }]}
    >
      <View style={styles.textRow}>
        <Ionicons
          name={icon}
          size={iconSize.md}
          color={colors.onSurfaceVariant}
        />
        <Text style={styles.message}>{message}</Text>
      </View>
      {action !== undefined && (
        <View style={styles.trailing}>
          <Button
            title={action.label}
            variant="text"
            size="sm"
            isLoading={action.isLoading}
            accessibilityLabel={action.accessibilityLabel}
            onPress={action.onPress}
          />
        </View>
      )}
      {action === undefined && status !== undefined && (
        <View style={[styles.trailing, styles.status]}>
          <Ionicons
            name={status.icon}
            size={iconSize.sm}
            color={colors.onSurfaceVariant}
          />
          <Text style={styles.statusLabel} numberOfLines={1}>
            {status.label}
          </Text>
        </View>
      )}
    </View>
  );
}

// Abaixo desta largura, o texto quebra a linha e a ação desce (fonte grande).
const TEXT_MIN_WIDTH = 160;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    notice: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: spacing.ms,
      paddingTop: spacing.ms,
      paddingHorizontal: spacing.md,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    textRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: TEXT_MIN_WIDTH,
    },
    message: { ...typography.bodySmall, color: c.onSurfaceVariant, flex: 1 },
    trailing: { marginLeft: 'auto' },
    status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    statusLabel: { ...typography.labelSmall, color: c.onSurfaceVariant },
  });
