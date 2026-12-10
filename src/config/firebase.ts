import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'; // tipos do build RN: ver "paths" em tsconfig.json
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';
import { Platform } from 'react-native';
import { emulatorHost } from './emulator-host';
import { FIREBASE_CONFIG, USE_FIREBASE_EMULATOR } from './firebase.config';

// Inicialização única do Firebase. Importe `auth` e `db` daqui; nunca chame
// initializeApp/initializeAuth em outro lugar.

const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(FIREBASE_CONFIG) : getApp();

// initializeAuth só pode rodar uma vez por app (o Fast Refresh reexecuta este módulo).
export const auth: Auth = isFirstInit
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    })
  : getAuth(app);

export const db = getDatabase(app);

if (__DEV__ && USE_FIREBASE_EMULATOR && isFirstInit) {
  // Mesmo host do servidor do Expo: funciona em simuladores e aparelhos físicos.
  const host = emulatorHost(Constants.expoConfig?.hostUri, Platform.OS);
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectDatabaseEmulator(db, host, 9000);
}
