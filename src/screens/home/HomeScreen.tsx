import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { HomeHeader } from '../../components/home/HomeHeader';
import { colors } from '../../components/theme';
import { toUserMessage } from '../../lib/errors';
import { signOut } from '../../modules/auth/auth.service';
import type { HomeTabParamList, RootScreenProps } from '../../navigation/types';
import { ContactsTab } from './ContactsTab';
import { ConversationsTab } from './ConversationsTab';
import { RequestsTab } from './RequestsTab';

const Tab = createMaterialTopTabNavigator<HomeTabParamList>();

const TAB_OPTIONS = {
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textMuted,
  tabBarIndicatorStyle: { backgroundColor: colors.primary },
  tabBarLabelStyle: { fontWeight: '700', textTransform: 'none' },
} as const;

export function HomeScreen({ navigation }: RootScreenProps<'Home'>) {
  // Após sair, o RootNavigator volta para o login sozinho.
  const handleSignOut = () => {
    signOut().catch(error => Alert.alert('Erro ao sair', toUserMessage(error)));
  };

  return (
    <View style={styles.screen}>
      <HomeHeader
        onAddContact={() => navigation.navigate('AddContact')}
        onSignOut={handleSignOut}
      />
      <Tab.Navigator screenOptions={TAB_OPTIONS}>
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
