import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { IconButton } from '../ui';

type MessageComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  isSending: boolean;
  maxLength: number;
};

/** Campo de mensagem + botão de enviar, no rodapé do chat. */
export function MessageComposer({
  text,
  onChangeText,
  onSend,
  isSending,
  maxLength,
}: MessageComposerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const canSend = text.trim().length > 0 && !isSending;

  return (
    <View
      style={[styles.composer, { paddingBottom: insets.bottom + spacing.sm }]}
    >
      <TextInput
        accessibilityLabel="Mensagem"
        style={styles.input}
        placeholder="Mensagem"
        placeholderTextColor={colors.onSurfaceVariant}
        selectionColor={colors.primary}
        multiline
        maxLength={maxLength}
        value={text}
        onChangeText={onChangeText}
      />
      <IconButton
        icon="send"
        label="Enviar mensagem"
        variant="filled"
        disabled={!canSend}
        onPress={onSend}
      />
    </View>
  );
}

const INPUT_MIN_HEIGHT = 44;
const INPUT_MAX_HEIGHT = 120;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: spacing.sm,
      paddingHorizontal: spacing.ms,
      paddingTop: spacing.sm,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    input: {
      flex: 1,
      minHeight: INPUT_MIN_HEIGHT,
      maxHeight: INPUT_MAX_HEIGHT,
      borderRadius: radius.xl + 2,
      borderWidth: 1,
      borderColor: c.outline,
      backgroundColor: c.surface,
      color: c.onSurface,
      fontSize: typography.body.fontSize,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.ms,
      paddingBottom: spacing.ms,
    },
  });
