import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { iconSize, spacing, typography, type ColorTokens } from '../theme';
import { Button, type IconName } from '../ui';

type ReadOnlyNoticeProps = {
  icon: IconName;
  message: string;
  /** Botão `text sm` opcional (ex.: "Enviar pedido", STEP-CON-03). */
  action?: { label: string; onPress: () => void };
};

/** Aviso no lugar do campo de mensagem numa conversa somente leitura (components.md §17). */
export function ReadOnlyNotice({ icon, message, action }: ReadOnlyNoticeProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.notice, { paddingBottom: spacing.ms + insets.bottom }]}
    >
      <Ionicons
        name={icon}
        size={iconSize.md}
        color={colors.onSurfaceVariant}
      />
      <Text style={styles.message}>{message}</Text>
      {action !== undefined && (
        <Button
          title={action.label}
          variant="text"
          size="sm"
          onPress={action.onPress}
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.ms,
      paddingTop: spacing.ms,
      paddingHorizontal: spacing.md,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    message: { ...typography.bodySmall, color: c.onSurfaceVariant, flex: 1 },
  });
