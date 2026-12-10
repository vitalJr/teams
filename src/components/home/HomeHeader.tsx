import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../images';
import { spacing } from '../theme';
import type { ColorTokens } from '../theme';
import { IconButton } from '../ui';
import { useThemedStyles } from '../../hooks/useTheme';

type HomeHeaderProps = {
  onAddContact: () => void;
  onSignOut: () => void;
};

export function HomeHeader({ onAddContact, onSignOut }: HomeHeaderProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.row}>
        <Image source={images.logo} style={styles.logo} />
        <Text style={styles.title}>Teams</Text>
      </View>
      <View style={[styles.row, styles.actions]}>
        <IconButton
          label="Adicionar contato"
          source={images.addContact}
          onPress={onAddContact}
        />
        <IconButton label="Sair" source={images.signOut} onPress={onSignOut} />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    header: {
      backgroundColor: c.primary,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      elevation: 5,
    },
    row: { flexDirection: 'row', alignItems: 'center' },
    actions: { gap: spacing.md },
    logo: { width: 44, height: 44 },
    title: {
      color: c.onPrimary,
      fontWeight: '700',
      fontSize: 20,
      marginLeft: spacing.sm,
    },
  });
