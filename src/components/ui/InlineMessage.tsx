import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import type { IconName } from './icons';

export type MessageTone = 'error' | 'success' | 'warning' | 'info';

type InlineMessageProps = {
  tone: MessageTone;
  /** Sem mensagem (`null`), nada é exibido. */
  message: string | null;
};

const TONE_ICONS: Record<MessageTone, IconName> = {
  error: 'alert-circle-outline',
  success: 'checkmark-circle-outline',
  warning: 'cloud-offline-outline',
  info: 'information-circle-outline',
};

/** Banner de mensagem que não pertence a um campo (credenciais, rede, sucesso). */
export function InlineMessage({ tone, message }: InlineMessageProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  if (message === null) {
    return null;
  }
  const contentColor = toneColors(colors, tone).content;
  const isError = tone === 'error';

  return (
    <View
      accessible
      accessibilityRole={isError ? 'alert' : undefined}
      accessibilityLiveRegion={isError ? undefined : 'polite'}
      style={[styles.container, styles[tone]]}
    >
      <Ionicons
        name={TONE_ICONS[tone]}
        size={iconSize.md}
        color={contentColor}
      />
      <Text style={[styles.text, { color: contentColor }]}>{message}</Text>
    </View>
  );
}

function toneColors(c: ColorTokens, tone: MessageTone) {
  switch (tone) {
    case 'error':
      return { background: c.errorContainer, content: c.onErrorContainer };
    case 'success':
      return { background: c.successContainer, content: c.onSuccessContainer };
    case 'warning':
      return { background: c.warningContainer, content: c.onWarningContainer };
    case 'info':
      return { background: c.primaryContainer, content: c.onPrimaryContainer };
  }
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      padding: spacing.ms,
      borderRadius: radius.md,
    },
    error: { backgroundColor: toneColors(c, 'error').background },
    success: { backgroundColor: toneColors(c, 'success').background },
    warning: { backgroundColor: toneColors(c, 'warning').background },
    info: { backgroundColor: toneColors(c, 'info').background },
    text: { ...typography.bodySmall, flex: 1 },
  });
