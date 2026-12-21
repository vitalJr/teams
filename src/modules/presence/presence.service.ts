import {
  onDisconnect,
  onValue,
  push,
  ref,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { AppState } from 'react-native';
import { db } from '../../config/firebase';
import type { PresenceState, PrivacySettings } from '../../lib/presence';
import type { Unsubscribe } from '../../lib/realtime';
import { subscribeConnection } from '../connection/connection.service';
import {
  createPresenceSession,
  type PresenceSession,
} from './presence-session';
import { parsePresence, parsePrivacySettings } from './presence.schema';

/** Espera máxima pela gravação offline ao sair da conta (W26b). */
export const SIGN_OUT_OFFLINE_TIMEOUT_MS = 3000;

const presencePath = (uid: string) => `presence/${uid}`;

/** Chave nova (gerada no aparelho, sem gravar nada) para uma conexão. */
export function newConnectionId(uid: string): string {
  const key = push(ref(db, `${presencePath(uid)}/connections`)).key;
  if (key === null) {
    throw new Error('Chave de conexão indisponível.');
  }
  return key;
}

/**
 * W26: registra o `onDisconnect` ANTES de gravar a conexão; se a conexão cair
 * entre os dois, nada fica "online" para sempre.
 */
export async function goOnline(
  uid: string,
  connId: string,
  isStillWanted: () => boolean = () => true,
): Promise<void> {
  const presenceRef = ref(db, presencePath(uid));
  await onDisconnect(presenceRef).update({
    [`connections/${connId}`]: null,
    lastSeenAt: serverTimestamp(),
  });
  // O app pode ter ido para o segundo plano enquanto o servidor respondia.
  if (!isStillWanted()) {
    return;
  }
  await set(ref(db, `${presencePath(uid)}/connections/${connId}`), true);
}

/** W26b: grava offline e cancela o `onDisconnect` (o "visto por último" fica certo no iOS). */
export async function goOffline(uid: string, connId: string): Promise<void> {
  await update(ref(db), {
    [`${presencePath(uid)}/connections/${connId}`]: null,
    [`${presencePath(uid)}/lastSeenAt`]: serverTimestamp(),
  });
  await onDisconnect(ref(db, presencePath(uid))).cancel();
}

/** Primeiro plano = `active`; `inactive` (ex.: central de controle) não muda nada. */
function subscribeForeground(
  onChange: (isForeground: boolean) => void,
): Unsubscribe {
  const subscription = AppState.addEventListener('change', state => {
    if (state === 'active') {
      onChange(true);
    } else if (state === 'background') {
      onChange(false);
    }
  });
  return () => subscription.remove();
}

let activeSession: { uid: string; session: PresenceSession } | null = null;

/**
 * Liga a presença à sessão logada. Retorna a função que a desliga (grava
 * offline sem esperar, ex.: o perfil deixou de ser válido sem `signOut()`).
 */
export function startPresence(uid: string): Unsubscribe {
  activeSession?.session.stop();
  const session = createPresenceSession({
    newConnectionId: () => newConnectionId(uid),
    goOnline: (connId, isStillWanted) => goOnline(uid, connId, isStillWanted),
    goOffline: connId => goOffline(uid, connId),
    subscribeConnection,
    subscribeForeground,
    isForeground: AppState.currentState !== 'background',
  });
  activeSession = { uid, session };
  // Pelo uid, e não pela sessão: uma sessão retomada (`resume`) também é desligada.
  return () => {
    if (activeSession?.uid === uid) {
      activeSession.session.stop();
      activeSession = null;
    }
  };
}

/**
 * Sair da conta (BR-ACS-005): offline antes do `signOut()`, sem travar a saída.
 * Retorna a função que religa a presença se o `signOut()` falhar.
 */
export async function endPresenceBeforeSignOut(): Promise<() => void> {
  const ending = activeSession;
  activeSession = null;
  if (ending === null) {
    return () => undefined;
  }
  await ending.session.end(SIGN_OUT_OFFLINE_TIMEOUT_MS);
  return () => {
    if (activeSession === null) {
      startPresence(ending.uid);
    }
  };
}

/** Escuta as preferências de privacidade de `uid` (ausente = tudo ligado). */
export function subscribePrivacySettings(
  uid: string,
  onData: (settings: PrivacySettings) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `privacySettings/${uid}`),
    snapshot => onData(parsePrivacySettings(snapshot.val())),
    onError,
  );
}

/** Escuta a presença do contato; cancelado pelas regras quando deixa de ser permitido. */
export function subscribePresence(
  uid: string,
  onData: (presence: PresenceState | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, presencePath(uid)),
    snapshot => onData(parsePresence(snapshot.val())),
    onError,
  );
}

/**
 * W28: grava o nó inteiro. Quem chama confere a conexão antes (BR-PRS-010): o
 * RTDB não resolve a promessa sem conexão. Sem limite de tempo aqui: o SDK
 * mantém a gravação na fila, e quem chama precisa saber quando ela termina.
 */
export function savePrivacySettings(
  uid: string,
  settings: Pick<PrivacySettings, 'showPresence' | 'showReadReceipts'>,
): Promise<void> {
  return set(ref(db, `privacySettings/${uid}`), {
    showPresence: settings.showPresence,
    showReadReceipts: settings.showReadReceipts,
    updatedAt: serverTimestamp(),
  });
}
