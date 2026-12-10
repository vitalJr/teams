import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../images';
import { colors, spacing } from '../theme';
import { IconButton, TextField } from '../ui';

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

const styles = StyleSheet.create({
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    backgroundColor: colors.primary,
  },
  input: { flex: 1, maxHeight: 120 },
});
