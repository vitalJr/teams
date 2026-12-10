import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { ChatHeaderTitle } from '../components/chat/ChatHeaderTitle';
import { LoadingView } from '../components/ui';
import { useAuthState } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { AddContactScreen } from '../screens/contacts/AddContactScreen';
import { ChatScreen } from '../screens/chat/ChatScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';
import { navigationThemeFor } from './navigationTheme';
import type { RootScreenProps, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// As telas disponíveis dependem da sessão: deslogado nunca alcança Home/Chat,
// e o botão "voltar" não leva de volta ao login depois de entrar.
export function RootNavigator() {
  const user = useAuthState();
  const theme = useTheme();
  const navigationTheme = useMemo(() => navigationThemeFor(theme), [theme]);
  const screenOptions = useMemo(
    () => ({ headerTintColor: theme.colors.primary }),
    [theme],
  );

  if (user === undefined) {
    return <LoadingView />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={screenOptions}>
        {user === null ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="SignUp"
              component={SignUpScreen}
              options={{ title: 'Criar conta' }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ title: 'Recuperar senha' }}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AddContact"
              component={AddContactScreen}
              options={{ title: 'Adicionar contato' }}
            />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={chatOptions}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/** Header do chat: avatar + nome do contato. */
function chatOptions({
  route,
}: Pick<RootScreenProps<'Chat'>, 'route'>): NativeStackNavigationOptions {
  const { name, contactId } = route.params;
  return {
    title: name,
    headerTitle: () => <ChatHeaderTitle name={name} uid={contactId} />,
  };
}
