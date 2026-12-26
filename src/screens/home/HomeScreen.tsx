import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import React, { useMemo } from 'react';
import { EmailVerificationNotice } from '../../components/home/EmailVerificationNotice';
import { TabBarIcon } from '../../components/home/TabBarIcon';
import { TabBarLabel } from '../../components/home/TabBarLabel';
import {
  TabHeader,
  type TabHeaderAction,
} from '../../components/home/TabHeader';
import {
  ActionSheet,
  ConnectionBanner,
  type IconName,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { usePendingRequestsCount } from '../../hooks/useContactRequests';
import { useUnreadConversationsCount } from '../../hooks/useConversations';
import { useEmailVerificationChecks } from '../../hooks/useEmailVerification';
import { useMyProfile } from '../../hooks/useMyProfile';
import {
  NEW_CONVERSATION_HINT,
  NEW_CONVERSATION_LABEL,
  useNewConversationMenu,
} from '../../hooks/useNewConversationMenu';
import { useTheme } from '../../hooks/useTheme';
import {
  pendingTabLabel,
  tabAccessibilityLabel,
  unreadTabLabel,
} from '../../lib/format';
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
  /** Mostra o aviso "Confirme seu e-mail" abaixo do cabeçalho (D18). */
  hasEmailNotice?: boolean;
  badgeCount?: number;
  /** Rótulo acessível de uma aba com badge (padrão: "{título}, n não lidas"). */
  badgeLabel?: (title: string, count: number) => string;
};

/** Opções de uma aba: cabeçalho próprio, ícone e rótulo (screens.md §0). */
function tabOptions({
  title,
  icon,
  iconFocused,
  action,
  isOffline,
  hasEmailNotice = false,
  badgeCount,
  badgeLabel = unreadTabLabel,
}: TabConfig): BottomTabNavigationOptions {
  return {
    title,
    tabBarAccessibilityLabel: tabAccessibilityLabel(
      title,
      badgeCount,
      badgeLabel,
    ),
    header: () => (
      <>
        <TabHeader title={title} action={action} />
        <ConnectionBanner isVisible={isOffline} />
        {hasEmailNotice && <EmailVerificationNotice />}
      </>
    ),
    tabBarIcon: ({ focused }) => (
      <TabBarIcon
        isFocused={focused}
        icon={icon}
        iconFocused={iconFocused}
        badgeCount={badgeCount}
      />
    ),
    tabBarLabel: ({ focused, children }) => (
      <TabBarLabel isFocused={focused}>{children}</TabBarLabel>
    ),
  };
}

export function HomeScreen({ navigation }: RootScreenProps<'Home'>) {
  const { colors } = useTheme();
  const isOffline = useIsOffline();
  const unreadConversations = useUnreadConversationsCount();
  const pendingRequests = usePendingRequestsCount();
  useEmailVerificationChecks();
  // Mantém o cache do meu nome em dia durante a sessão (ex.: nome trocado em
  // outro aparelho): os envios copiam o meu nome e as regras o comparam.
  useMyProfile();
  const newConversation = useNewConversationMenu();
  const openNewConversation = newConversation.open;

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
    // Conversas: um botão para começar qualquer conversa (D48).
    const startConversation: TabHeaderAction = {
      icon: 'create-outline',
      label: NEW_CONVERSATION_LABEL,
      hint: NEW_CONVERSATION_HINT,
      onPress: openNewConversation,
    };
    return {
      conversations: tabOptions({
        title: 'Conversas',
        icon: 'chatbubble-outline',
        iconFocused: 'chatbubble',
        action: startConversation,
        isOffline,
        hasEmailNotice: true,
        badgeCount: unreadConversations,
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
        badgeCount: pendingRequests,
        badgeLabel: pendingTabLabel,
      }),
      account: tabOptions({
        title: 'Conta',
        icon: 'person-circle-outline',
        iconFocused: 'person-circle',
        isOffline,
        hasEmailNotice: true,
      }),
    };
  }, [
    navigation,
    isOffline,
    unreadConversations,
    pendingRequests,
    openNewConversation,
  ]);

  return (
    <>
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
      <ActionSheet {...newConversation.sheet} />
    </>
  );
}
