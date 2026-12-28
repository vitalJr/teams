import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import {
  iconSize,
  radius,
  spacing,
  typography,
  type ColorTokens,
} from '../theme';
import { Button, type ButtonVariant } from './Button';
import type { IconName } from './icons';

export type StateAction = {
  title: string;
  onPress: () => void;
  icon?: IconName;
};

type StateViewProps = {
  icon: IconName;
  title: string;
  description?: string;
  action?: StateAction;
  /** Ação de texto abaixo da principal (ex.: "Sair"). */
  secondaryAction?: StateAction;
  /** Cores do círculo do ícone: `error` e `warning` usam os pares de cada tom. */
  tone?: StateTone;
  actionVariant?: ButtonVariant;
  /** Linha de status no lugar da ação: spinner + texto (ex.: "Verificando…"). */
  status?: string;
  /** `alert`: o título é anunciado ao aparecer (ex.: Resultado incerto). */
  titleRole?: 'header' | 'alert';
  /** Margem lateral; padrão `spacing.xl` (Resultado incerto usa `spacing.lg`, §16.2). */
  sidePadding?: number;
  /**
   * Rola quando não cabe (fonte grande, teclado aberto). `false` quando já
   * está dentro de algo que rola (lista vazia, tela com `ScrollView`).
   */
  isScrollable?: boolean;
};

type StateTone = 'primary' | 'error' | 'warning';

const circleColors = (colors: ColorTokens, tone: StateTone) => {
  if (tone === 'error') {
    return { background: colors.errorContainer, icon: colors.onErrorContainer };
  }
  if (tone === 'warning') {
    return {
      background: colors.warningContainer,
      icon: colors.onWarningContainer,
    };
  }
  return {
    background: colors.primaryContainer,
    icon: colors.onPrimaryContainer,
  };
};

/** Base do `EmptyState` e do `ErrorState`: ícone, título, descrição e ação. */
export function StateView({
  icon,
  title,
  description,
  action,
  secondaryAction,
  tone = 'primary',
  actionVariant = 'filled',
  status,
  titleRole = 'header',
  sidePadding = spacing.xl,
  isScrollable = true,
}: StateViewProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const circle = circleColors(colors, tone);
  const contentStyle = [styles.content, { paddingHorizontal: sidePadding }];

  const content = (
    <>
      <View style={[styles.circle, { backgroundColor: circle.background }]}>
        <Ionicons name={icon} size={iconSize.hero} color={circle.icon} />
      </View>
      <Text accessibilityRole={titleRole} style={styles.title}>
        {title}
      </Text>
      {description !== undefined && (
        <Text style={styles.description}>{description}</Text>
      )}
      {status !== undefined && <StateStatus status={status} />}
      {action !== undefined && (
        <View style={styles.action}>
          <Button
            title={action.title}
            icon={action.icon}
            variant={actionVariant}
            fullWidth={false}
            onPress={action.onPress}
          />
        </View>
      )}
      {secondaryAction !== undefined && (
        <Button
          title={secondaryAction.title}
          icon={secondaryAction.icon}
          variant="text"
          fullWidth={false}
          onPress={secondaryAction.onPress}
        />
      )}
    </>
  );

  return isScrollable ? (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[contentStyle, styles.scrollContent]}
      keyboardShouldPersistTaps="handled"
    >
      {content}
    </ScrollView>
  ) : (
    <View style={[styles.screen, contentStyle]}>{content}</View>
  );
}

/**
 * Linha de status (spinner + texto). Região viva para o Android; no iOS ela
 * não é lida, e o texto é anunciado ao aparecer (como no Trocar senha).
 */
function StateStatus({ status }: { status: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(status);
    }
  }, [status]);

  return (
    <View
      style={styles.status}
      accessible
      accessibilityLabel={status}
      accessibilityLiveRegion="polite"
    >
      <ActivityIndicator size="small" color={colors.onSurfaceVariant} />
      <Text style={styles.statusText}>{status}</Text>
    </View>
  );
}

const CIRCLE_SIZE = 96;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1 },
    scrollContent: { flexGrow: 1 },
    content: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xl,
    },
    circle: {
      width: CIRCLE_SIZE,
      height: CIRCLE_SIZE,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.sm,
    },
    title: { ...typography.title, color: c.onSurface, textAlign: 'center' },
    description: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
    action: { marginTop: spacing.sm },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    statusText: { ...typography.labelSmall, color: c.onSurfaceVariant },
  });
