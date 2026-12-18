import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCounterAnnouncements } from '../../hooks/useCounterAnnouncements';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { characterCounter } from '../../lib/composer';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { IconButton } from '../ui';

type MessageComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  maxLength: number;
  autoFocus?: boolean;
  /** "Anexar imagem" (STEP-ATT-02): abre "Câmera" / "Galeria". */
  onAttach?: () => void;
};

/** Campo de mensagem + botões de anexar e enviar, no rodapé do chat. */
export function MessageComposer({
  text,
  onChangeText,
  onSend,
  maxLength,
  autoFocus = false,
  onAttach,
}: MessageComposerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isKeyboardVisible = useKeyboardHeight() > 0;
  const counter = characterCounter(text.length, maxLength);
  // O envio é otimista: o campo nunca fica preso esperando o servidor.
  const canSend = text.trim().length > 0;
  useCounterAnnouncements(counter?.label ?? null, counter?.isAtLimit ?? false);

  // A área segura de baixo só vale com o teclado fechado.
  const paddingBottom = (isKeyboardVisible ? 0 : insets.bottom) + spacing.sm;

  return (
    <View style={[styles.composer, { paddingBottom }]}>
      {counter !== null && (
        <Text
          style={[styles.counter, counter.isAtLimit && styles.counterLimit]}
        >
          {counter.label}
        </Text>
      )}
      <View style={styles.row}>
        {onAttach !== undefined && (
          <IconButton
            icon="image-outline"
            label="Anexar imagem"
            onPress={onAttach}
          />
        )}
        <TextInput
          accessibilityLabel="Mensagem"
          style={styles.input}
          placeholder="Mensagem"
          placeholderTextColor={colors.onSurfaceVariant}
          selectionColor={colors.primary}
          multiline
          autoFocus={autoFocus}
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
    </View>
  );
}

const INPUT_MIN_HEIGHT = 44;
const INPUT_MAX_HEIGHT = 120;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    composer: {
      paddingHorizontal: spacing.ms,
      paddingTop: spacing.sm,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
    },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
    counter: {
      ...typography.caption,
      color: c.onSurfaceVariant,
      textAlign: 'right',
      marginBottom: spacing.xs,
    },
    counterLimit: { color: c.error },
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
