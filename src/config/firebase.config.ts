// Configuração do app cliente do Firebase.
//
// Estes valores NÃO são segredos: vão embutidos em qualquer app cliente.
// A proteção real vem de:
//   1. database.rules.json (Security Rules do Realtime Database);
//   2. restrições da API key no Google Cloud Console (apps Android/iOS + APIs permitidas).
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyChr_7Arj0Yos9sYgpie6UkEDF1_D8uEiQ',
  authDomain: 'teams-fc3ac.firebaseapp.com',
  databaseURL: 'https://teams-fc3ac.firebaseio.com',
  projectId: 'teams-fc3ac',
  storageBucket: 'teams-fc3ac.appspot.com',
  messagingSenderId: '768620138569',
  appId: '1:768620138569:web:2f5f78747fedcd28ea2f98',
} as const;

/** Em desenvolvimento, aponta Auth e Database para o Firebase Emulator Suite. */
export const USE_FIREBASE_EMULATOR = false;
