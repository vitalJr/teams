import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { IconButton } from '../ui';

type HomeHeaderProps = {
  onAddContact: () => void;
  onSignOut: () => void;
};

export function HomeHeader({ onAddContact, onSignOut }: HomeHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <Text style={styles.title}>Prosa</Text>
      <View style={styles.actions}>
        <IconButton
          icon="person-add-outline"
          label="Adicionar contato"
          variant="tonal"
          onPress={onAddContact}
        />
        <IconButton icon="log-out-outline" label="Sair" onPress={onSignOut} />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    header: {
      backgroundColor: c.surface,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    actions: { flexDirection: 'row', alignItems: 'center' },
    title: { ...typography.headline, color: c.onSurface },
  });
