import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import React from 'react';
import {
  Alert,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../../components/theme';
import { toUserMessage } from '../../lib/errors';
import { signOut } from '../../modules/auth/auth.service';
import type { HomeTabParamList, RootScreenProps } from '../../navigation/types';
import { ContactsTab } from './ContactsTab';
import { ConversationsTab } from './ConversationsTab';
import { RequestsTab } from './RequestsTab';

const Tab = createMaterialTopTabNavigator<HomeTabParamList>();

export function HomeScreen({ navigation }: RootScreenProps<'Home'>) {
  const insets = useSafeAreaInsets();

  const handleSignOut = () => {
    signOut().catch(error => Alert.alert('Erro ao sair', toUserMessage(error)));
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.brand}>
          <Image
            source={require('../../../img/teams.png')}
            style={styles.logo}
          />
          <Text style={styles.title}>Teams</Text>
        </View>
        <View style={styles.brand}>
          <HeaderIcon
            label="Adicionar contato"
            source={require('../../../img/add.png')}
            onPress={() => navigation.navigate('AddContact')}
          />
          <HeaderIcon
            label="Sair"
            source={require('../../../img/sair.png')}
            onPress={handleSignOut}
          />
        </View>
      </View>

      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarIndicatorStyle: { backgroundColor: colors.primary },
          tabBarLabelStyle: { fontWeight: '700', textTransform: 'none' },
        }}
      >
        <Tab.Screen
          name="Conversations"
          component={ConversationsTab}
          options={{ title: 'Conversas' }}
        />
        <Tab.Screen
          name="Contacts"
          component={ContactsTab}
          options={{ title: 'Contatos' }}
        />
        <Tab.Screen
          name="Requests"
          component={RequestsTab}
          options={{ title: 'Pedidos' }}
        />
      </Tab.Navigator>
    </View>
  );
}

type HeaderIconProps = {
  label: string;
  source: React.ComponentProps<typeof Image>['source'];
  onPress: () => void;
};

function HeaderIcon({ label, source, onPress }: HeaderIconProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}
    >
      <Image source={source} style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 5,
  },
  brand: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 44, height: 44 },
  title: {
    color: colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 20,
    marginLeft: spacing.sm,
  },
  iconButton: { marginLeft: spacing.md },
  icon: { width: 30, height: 30 },
});
