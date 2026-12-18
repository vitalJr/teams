import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  /** Troca o ícone padrão do tom (ex.: permissão, `lock-closed-outline`). */
  icon?: IconName;
  /** Ação abaixo do texto (ex.: "Abrir ajustes"), na cor do texto. */
  action?: { label: string; onPress: () => void };
};

const TONE_ICONS: Record<MessageTone, IconName> = {
  error: 'alert-circle-outline',
  success: 'checkmark-circle-outline',
  warning: 'cloud-offline-outline',
  info: 'information-circle-outline',
};

/** Banner de mensagem que não pertence a um campo (credenciais, rede, sucesso). */
export function InlineMessage({
  tone,
  message,
  icon,
  action,
}: InlineMessageProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  if (message === null) {
    return null;
  }
  const contentColor = toneColors(colors, tone).content;
  const isError = tone === 'error';

  const announcement = {
    accessibilityRole: isError ? ('alert' as const) : undefined,
    accessibilityLiveRegion: isError ? undefined : ('polite' as const),
  };

  // Com ação, só o texto é um elemento acessível: o botão precisa ser focável.
  return (
    <View
      accessible={action === undefined}
      {...(action === undefined ? announcement : {})}
      style={[styles.container, styles[tone]]}
    >
      <Ionicons
        name={icon ?? TONE_ICONS[tone]}
        size={iconSize.md}
        color={contentColor}
      />
      <View style={styles.body}>
        <Text
          {...(action === undefined
            ? {}
            : { accessible: true, ...announcement })}
          style={[styles.text, { color: contentColor }]}
        >
          {message}
        </Text>
        {action !== undefined && (
          <Pressable
            accessibilityRole="button"
            hitSlop={spacing.sm}
            onPress={action.onPress}
            style={styles.action}
          >
            <Text style={[styles.actionText, { color: contentColor }]}>
              {action.label}
            </Text>
          </Pressable>
        )}
      </View>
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
    body: { flex: 1, alignItems: 'flex-start', gap: spacing.xs },
    text: { ...typography.bodySmall },
    action: { minHeight: 32, justifyContent: 'center' },
    actionText: { ...typography.labelSmall, fontWeight: '700' },
  });
