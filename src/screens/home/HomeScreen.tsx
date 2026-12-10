import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import React, { useMemo } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { HomeHeader } from '../../components/home/HomeHeader';
import type { ColorTokens } from '../../components/theme';
import { toUserMessage } from '../../lib/errors';
import { signOut } from '../../modules/auth/auth.service';
import type { HomeTabParamList, RootScreenProps } from '../../navigation/types';
import { ContactsTab } from './ContactsTab';
import { ConversationsTab } from './ConversationsTab';
import { RequestsTab } from './RequestsTab';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';

const Tab = createMaterialTopTabNavigator<HomeTabParamList>();

export function HomeScreen({ navigation }: RootScreenProps<'Home'>) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const tabOptions = useMemo(
    () =>
      ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarIndicatorStyle: { backgroundColor: colors.primary },
        tabBarStyle: { backgroundColor: colors.surface },
        tabBarLabelStyle: { fontWeight: '700', textTransform: 'none' },
      } as const),
    [colors],
  );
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
      <Tab.Navigator screenOptions={tabOptions}>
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

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
