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
  /** `error` usa as cores de erro no círculo do ícone. */
  tone?: 'primary' | 'error';
  actionVariant?: ButtonVariant;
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
}: StateViewProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const isError = tone === 'error';

  return (
    <View style={styles.container}>
      <View style={[styles.circle, isError && styles.circleError]}>
        <Ionicons
          name={icon}
          size={iconSize.hero}
          color={isError ? colors.onErrorContainer : colors.onPrimaryContainer}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {description !== undefined && (
        <Text style={styles.description}>{description}</Text>
      )}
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
    </View>
  );
}

const CIRCLE_SIZE = 96;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      padding: spacing.xl,
    },
    circle: {
      width: CIRCLE_SIZE,
      height: CIRCLE_SIZE,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryContainer,
      marginBottom: spacing.sm,
    },
    circleError: { backgroundColor: c.errorContainer },
    title: { ...typography.title, color: c.onSurface, textAlign: 'center' },
    description: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      textAlign: 'center',
    },
    action: { marginTop: spacing.sm },
  });
