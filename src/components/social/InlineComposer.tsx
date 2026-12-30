import React, { useState, type Ref } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { social } from '../socialTokens';
import { radius, spacing, typography, type ColorTokens } from '../theme';
import { Button, type TextFieldRef } from '../ui';

export const SEND_LABEL = 'Enviar';
export const SENDING_LABEL = 'Enviando…';

const VISIBLE_LINES = 2;
const BORDER = 1;
const BORDER_ACTIVE = 2;

type InlineComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  maxLength: number;
  /** "n/limite" quando visível (a partir de 90%), ou `null`. */
  counterText: string | null;
  /** No limite, o contador fica `onSurface` semibold, sem ser erro (design social §4). */
  isAtLimit: boolean;
  canSend: boolean;
  isSending: boolean;
  onSend: () => void;
  autoFocus?: boolean;
  ref?: Ref<TextFieldRef>;
};

/**
 * Campo multilinha + "Enviar" num cartão (`InlineComposer`, design social §6),
 * no topo da lista de recados. O placeholder também é o rótulo lido.
 */
export function InlineComposer({
  value,
  onChangeText,
  placeholder,
  maxLength,
  counterText,
  isAtLimit,
  canSend,
  isSending,
  onSend,
  autoFocus = false,
  ref,
}: InlineComposerProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.card}>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        selectionColor={colors.primary}
        maxLength={maxLength}
        multiline
        autoFocus={autoFocus}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={[styles.input, isFocused && styles.inputFocused]}
      />
      <View style={styles.footer}>
        {counterText !== null && (
          <Text style={[styles.counter, isAtLimit && styles.counterAtLimit]}>
            {counterText}
          </Text>
        )}
        <Button
          title={SEND_LABEL}
          loadingTitle={SENDING_LABEL}
          icon="send"
          size="sm"
          isLoading={isSending}
          disabled={!canSend || isSending}
          onPress={onSend}
        />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    card: {
      marginHorizontal: social.card.marginHorizontal,
      padding: social.card.paddingHorizontal,
      borderRadius: social.card.radius,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
      backgroundColor: c.surface,
      gap: spacing.sm,
    },
    input: {
      ...typography.body,
      color: c.onSurface,
      minHeight: VISIBLE_LINES * typography.body.lineHeight + 2 * spacing.ms,
      textAlignVertical: 'top',
      borderRadius: radius.md,
      borderWidth: BORDER,
      borderColor: c.outline,
      paddingHorizontal: spacing.md - BORDER,
      paddingVertical: spacing.ms,
    },
    inputFocused: {
      borderWidth: BORDER_ACTIVE,
      borderColor: c.primary,
      paddingHorizontal: spacing.md - BORDER_ACTIVE,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.ms,
    },
    counter: { ...typography.caption, color: c.onSurfaceVariant },
    counterAtLimit: { color: c.onSurface, fontWeight: '600' },
  });
