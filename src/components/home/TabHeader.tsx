import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { IconButton, type IconName } from '../ui';

export type TabHeaderAction = {
  icon: IconName;
  label: string;
  /** Dica do leitor de tela, quando o toque não é óbvio pelo rótulo. */
  hint?: string;
  onPress: () => void;
};

type TabHeaderProps = {
  title: string;
  /** Botão tonal à direita do título (D17), nas abas de lista. */
  action?: TabHeaderAction;
  /** Depois da ação, no canto direito (ex.: avatar "Meu perfil" em Novidades). */
  trailing?: ReactNode;
};

/** Cabeçalho das abas: título grande à esquerda e, opcionalmente, uma ação. */
export function TabHeader({ title, action, trailing }: TabHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {action !== undefined && (
        <IconButton
          icon={action.icon}
          label={action.label}
          accessibilityHint={action.hint}
          variant="tonal"
          onPress={action.onPress}
        />
      )}
      {trailing}
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 56,
      paddingLeft: spacing.md,
      paddingRight: spacing.xs,
      paddingBottom: spacing.xs,
      backgroundColor: c.surface,
    },
    // Em fonte grande o título corta com "…" antes de empurrar os botões.
    title: { ...typography.headline, color: c.onSurface, flex: 1 },
  });
