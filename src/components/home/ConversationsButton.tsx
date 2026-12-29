import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { unreadTabLabel } from '../../lib/format';
import { iconSize, radius, sizes, spacing, type ColorTokens } from '../theme';
import { Badge, IconButton } from '../ui';

export const CONVERSATIONS_TITLE = 'Conversas';
export const CONVERSATIONS_BUTTON_HINT = 'Abre a lista de conversas.';

type ConversationsButtonProps = {
  /** Conversas com não lidas (BR-UNR-003); 0 = sem número. */
  unreadCount: number;
  onPress: () => void;
};

/**
 * Ícone de conversas no cabeçalho de Novidades (FR-SOC-018, design social
 * SOC-11): o único lugar que mostra o número de conversas com não lidas.
 */
export function ConversationsButton({
  unreadCount,
  onPress,
}: ConversationsButtonProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View>
      <IconButton
        icon="chatbubble-outline"
        label={unreadTabLabel(CONVERSATIONS_TITLE, unreadCount)}
        accessibilityHint={CONVERSATIONS_BUTTON_HINT}
        onPress={onPress}
      />
      {unreadCount > 0 && (
        <View style={styles.badge} pointerEvents="none">
          <Badge count={unreadCount} />
        </View>
      )}
    </View>
  );
}

const BADGE_BORDER = 2;
const ICON_INSET = (sizes.touchTarget - iconSize.lg) / 2;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    // Sobrepõe ~8 do canto superior direito do ícone, dentro da área de 48.
    badge: {
      position: 'absolute',
      top: ICON_INSET - spacing.sm - BADGE_BORDER,
      left: ICON_INSET + iconSize.lg - spacing.sm - BADGE_BORDER,
      borderWidth: BADGE_BORDER,
      borderColor: c.surface,
      borderRadius: radius.pill,
    },
  });
