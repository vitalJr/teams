import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../images';
import { spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { IconButton, TextField } from '../ui';
import { useThemedStyles } from '../../hooks/useTheme';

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
  const insets = useSafeAreaInsets();
  const canSend = text.trim().length > 0 && !isSending;

  return (
    <View
      style={[styles.composer, { paddingBottom: insets.bottom + spacing.sm }]}
    >
      <TextField
        style={styles.input}
        placeholder="Mensagem"
        multiline
        maxLength={maxLength}
        value={text}
        onChangeText={onChangeText}
      />
      <IconButton
        label="Enviar mensagem"
        source={images.send}
        size="lg"
        disabled={!canSend}
        onPress={onSend}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingTop: spacing.sm,
      backgroundColor: c.primary,
    },
    input: { flex: 1, maxHeight: 120 },
  });
