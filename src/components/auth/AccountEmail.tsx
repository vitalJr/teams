import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';

type AccountEmailProps = { email: string };

/** E-mail da conta só para leitura (não é um campo, para não parecer editável). */
export function AccountEmail({ email }: AccountEmailProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View
      accessible
      accessibilityLabel={`E-mail da conta: ${email}. Não pode ser alterado.`}
      style={styles.container}
    >
      <Text style={styles.label}>E-mail</Text>
      <Text style={styles.email}>{email}</Text>
      <Text style={styles.helper}>
        É o e-mail da sua conta e não pode ser alterado.
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    container: { gap: spacing.xs },
    label: { ...typography.labelSmall, color: c.onSurface },
    email: { ...typography.body, color: c.onSurface },
    helper: { ...typography.bodySmall, color: c.onSurfaceVariant },
  });
