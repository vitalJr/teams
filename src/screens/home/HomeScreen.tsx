import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import React, { useMemo } from 'react';
import { TabBarIcon } from '../../components/home/TabBarIcon';
import { TabBarLabel } from '../../components/home/TabBarLabel';
import {
  TabHeader,
  type TabHeaderAction,
} from '../../components/home/TabHeader';
import { ConnectionBanner, type IconName } from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useTheme } from '../../hooks/useTheme';
import type { HomeTabParamList, RootScreenProps } from '../../navigation/types';
import { AccountTab } from './AccountTab';
import { ContactsTab } from './ContactsTab';
import { ConversationsTab } from './ConversationsTab';
import { RequestsTab } from './RequestsTab';

const Tab = createBottomTabNavigator<HomeTabParamList>();

type TabConfig = {
  title: string;
  icon: IconName;
  iconFocused: IconName;
  action?: TabHeaderAction;
  isOffline: boolean;
};

/** Opções de uma aba: cabeçalho próprio, ícone e rótulo (screens.md §0). */
function tabOptions({
  title,
  icon,
  iconFocused,
  action,
  isOffline,
}: TabConfig): BottomTabNavigationOptions {
  return {
    title,
    header: () => (
      <>
        <TabHeader title={title} action={action} />
        <ConnectionBanner isVisible={isOffline} />
      </>
    ),
    tabBarIcon: ({ focused }) => (
      <TabBarIcon isFocused={focused} icon={icon} iconFocused={iconFocused} />
    ),
    tabBarLabel: ({ focused, children }) => (
      <TabBarLabel isFocused={focused}>{children}</TabBarLabel>
    ),
  };
}

export function HomeScreen({ navigation }: RootScreenProps<'Home'>) {
  const { colors } = useTheme();
  const isOffline = useIsOffline();

  const screenOptions = useMemo<BottomTabNavigationOptions>(
    () => ({
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.outlineVariant,
        borderTopWidth: 1,
      },
      sceneStyle: { backgroundColor: colors.background },
    }),
    [colors],
  );

  const options = useMemo(() => {
    const addContact: TabHeaderAction = {
      icon: 'person-add-outline',
      label: 'Adicionar contato',
      onPress: () => navigation.navigate('AddContact'),
    };
    return {
      conversations: tabOptions({
        title: 'Conversas',
        icon: 'chatbubble-outline',
        iconFocused: 'chatbubble',
        action: addContact,
        isOffline,
      }),
      contacts: tabOptions({
        title: 'Contatos',
        icon: 'people-outline',
        iconFocused: 'people',
        action: addContact,
        isOffline,
      }),
      requests: tabOptions({
        title: 'Pedidos',
        icon: 'mail-outline',
        iconFocused: 'mail',
        action: addContact,
        isOffline,
      }),
      account: tabOptions({
        title: 'Conta',
        icon: 'person-circle-outline',
        iconFocused: 'person-circle',
        isOffline,
      }),
    };
  }, [navigation, isOffline]);

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="Conversations"
        component={ConversationsTab}
        options={options.conversations}
      />
      <Tab.Screen
        name="Contacts"
        component={ContactsTab}
        options={options.contacts}
      />
      <Tab.Screen
        name="Requests"
        component={RequestsTab}
        options={options.requests}
      />
      <Tab.Screen
        name="Account"
        component={AccountTab}
        options={options.account}
      />
    </Tab.Navigator>
  );
}
