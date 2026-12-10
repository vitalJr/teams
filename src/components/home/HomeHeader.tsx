import React from 'react';
import { Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../images';
import { colors, spacing } from '../theme';
import { IconButton } from '../ui';

type HomeHeaderProps = {
  onAddContact: () => void;
  onSignOut: () => void;
};

export function HomeHeader({ onAddContact, onSignOut }: HomeHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <StatusBar barStyle="light-content" />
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

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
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
    color: colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 20,
    marginLeft: spacing.sm,
  },
});
