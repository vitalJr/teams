import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  elevation,
  iconSize,
  radius,
  sizes,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';

type NewMessagesButtonProps = {
  /** Chegou mensagem enquanto eu lia as antigas: mostra a pílula com texto. */
  hasNewMessages: boolean;
  onPress: () => void;
};

const PILL_HEIGHT = 40;

/**
 * Botão flutuante que leva ao fim do chat (FR-HIS-002): pílula "Novas
 * mensagens" quando chegou mensagem, ou só o círculo com a seta quando não.
 */
export function NewMessagesButton({
  hasNewMessages,
  onPress,
}: NewMessagesButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const label = hasNewMessages
    ? 'Novas mensagens'
    : 'Ir para a mensagem mais recente';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.touchArea}
    >
      {({ pressed }) => (
        <View style={hasNewMessages ? styles.pill : styles.circle}>
          {pressed && <View style={styles.pressedOverlay} />}
          <Ionicons
            name="arrow-down"
            size={iconSize.md}
            color={hasNewMessages ? colors.onPrimary : colors.onSurface}
          />
          {hasNewMessages && <Text style={styles.text}>{label}</Text>}
        </View>
      )}
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    touchArea: {
      minHeight: sizes.touchTarget,
      minWidth: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pill: {
      // Altura mínima: acima de 200% (iOS) o texto quebra sem ser cortado.
      minHeight: PILL_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: c.primary,
      ...elevation.level2,
    },
    circle: {
      width: sizes.touchTarget,
      height: sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      backgroundColor: c.surface,
      ...elevation.level2,
    },
    pressedOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius: radius.pill,
      backgroundColor: c.pressedOverlay,
    },
    text: { ...typography.labelSmall, color: c.onPrimary },
  });
