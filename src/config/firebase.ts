import AsyncStorage from '@react-native-async-storage/async-storage';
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
  // O emulador Android enxerga a máquina host como 10.0.2.2.
  const host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectDatabaseEmulator(db, host, 9000);
}
