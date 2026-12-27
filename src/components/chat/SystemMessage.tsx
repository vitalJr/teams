import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  menuAccessibilityActions,
  menuOptionFromAction,
  MESSAGE_ACTIONS_HINT,
  type MessageMenuOption,
} from '../../lib/message-menu';
import {
  systemMessageAccessibilityLabel,
  textParts,
  type NameRange,
} from '../../lib/system-messages';
import { radius, spacing, typography, type ColorTokens } from '../theme';

type SystemMessageProps = {
  /** Já montado por `systemMessageText`. */
  text: string;
  /** Trechos em peso 600 (os nomes). */
  nameRanges: readonly NameRange[];
  /** Hora formatada, só para o rótulo acessível. */
  time: string;
  /** Só "Apagar para mim" (BR-MSG-007); vazio = sem menu. */
  menuOptions?: readonly MessageMenuOption[];
  onLongPress?: () => void;
  onMenuAction?: (option: MessageMenuOption) => void;
};

/** Mensagem de sistema do grupo: linha centralizada sem balão e sem hora visível (components.md §19). */
export function SystemMessage({
  text,
  nameRanges,
  time,
  menuOptions = [],
  onLongPress,
  onMenuAction,
}: SystemMessageProps) {
  const styles = useThemedStyles(createStyles);
  const [isHeld, setIsHeld] = useState(false);
  const hasMenu = menuOptions.length > 0;

  return (
    <View style={styles.row}>
      <Pressable
        accessible
        accessibilityRole="text"
        accessibilityLabel={systemMessageAccessibilityLabel(text, time)}
        accessibilityHint={hasMenu ? MESSAGE_ACTIONS_HINT : undefined}
        accessibilityActions={menuAccessibilityActions(menuOptions, 'system')}
        onAccessibilityAction={event => {
          const option = menuOptionFromAction(
            event.nativeEvent.actionName,
            menuOptions,
          );
          if (option !== undefined) {
            onMenuAction?.(option);
          }
        }}
        onLongPress={
          hasMenu
            ? () => {
                setIsHeld(true);
                onLongPress?.();
              }
            : undefined
        }
        onPressOut={() => setIsHeld(false)}
        style={[styles.pressable, isHeld && styles.held]}
      >
        <Text style={styles.text}>
          {textParts(text, nameRanges).map(part => (
            <Text key={part.start} style={part.isName && styles.name}>
              {part.text}
            </Text>
          ))}
        </Text>
      </Pressable>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    row: { alignItems: 'center', marginVertical: spacing.sm },
    pressable: {
      maxWidth: '85%',
      paddingVertical: spacing.xxs,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.sm,
    },
    held: { backgroundColor: c.pressedOverlay },
    text: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
    name: { fontWeight: '600' },
  });
