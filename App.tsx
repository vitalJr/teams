import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SnackbarProvider } from './src/components/ui';
import { AuthProvider } from './src/hooks/useAuth';
import { ProfileProvider } from './src/hooks/useProfile';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <SnackbarProvider>
        <AuthProvider>
          <ProfileProvider>
            <RootNavigator />
          </ProfileProvider>
        </AuthProvider>
      </SnackbarProvider>
    </SafeAreaProvider>
  );
}
