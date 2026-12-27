import { get, onValue, ref, update } from 'firebase/database';
import { db } from '../../config/firebase';
import {
  buildLeftoverCleanup,
  createDeletedUsers,
  type LeftoverList,
} from '../../lib/deleted-users';
import type { Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { requireUser, subscribeAuthState } from '../auth/auth.service';

/** Leitura pequena (~40 B); sem resposta nesse tempo, a tela segue como hoje. */
export const DELETED_MARKER_READ_TIMEOUT_MS = 10000;

const markerPath = (uid: string) => `deletedUsers/${uid}`;

async function readDeletedMarker(uid: string): Promise<boolean> {
  const snapshot = await withTimeout(
    get(ref(db, markerPath(uid))),
    DELETED_MARKER_READ_TIMEOUT_MS,
  );
  return snapshot.exists();
}

/** Marcadores lidos nesta sessão, o ponto único de toda tela (A27). */
const deletedUsers = createDeletedUsers(readDeletedMarker);

let sessionUid: string | null | undefined;
let isWatchingSession = false;

/** Ao sair ou trocar de conta, os negativos da sessão são esquecidos. */
function clearWhenSessionChanges() {
  if (isWatchingSession) {
    return;
  }
  isWatchingSession = true;
  subscribeAuthState(user => {
    const currentUid = user?.uid ?? null;
    if (sessionUid !== undefined && currentUid !== sessionUid) {
      deletedUsers.clear();
    }
    sessionUid = currentUid;
  });
}

export const subscribeDeletedUsers = (listener: () => void): Unsubscribe => {
  clearWhenSessionChanges();
  return deletedUsers.subscribe(listener);
};

export const getDeletedUsersSnapshot = deletedUsers.getSnapshot;

/** Confere os uids ainda não lidos nesta sessão (uma leitura por uid). */
export const checkDeletedUsers = (uids: readonly string[]): void =>
  deletedUsers.check(uids);

/**
 * `isDeleted(uid)`: lê no servidor, mesmo com o negativo da sessão, e guarda o
 * resultado. Gatilho de uma ação negada (envio, S-DEL-9). `false` se a leitura
 * falha.
 */
export const recheckDeletedUser = (uid: string): Promise<boolean> =>
  deletedUsers.recheck(uid);

/** Já se sabe, nesta sessão, que `uid` foi excluído (sem ler nada). */
export const isKnownDeleted = (uid: string): boolean =>
  deletedUsers.getSnapshot().get(uid) === 'deleted';

/**
 * Escuta o marcador de `uid` enquanto o chat 1:1 (ou o perfil) com ele está
 * aberto: o campo de envio some na hora (§9 dos requisitos). Erro de leitura
 * não muda nada.
 */
export function watchDeletedMarker(uid: string): Unsubscribe {
  clearWhenSessionChanges();
  return onValue(
    ref(db, markerPath(uid)),
    snapshot => deletedUsers.setMarker(uid, snapshot.exists()),
    () => undefined,
  );
}

/**
 * Limpeza tardia (BR-DEL-007, Q-DM-14 = A): o dono da lista apaga a entrada
 * que aponta para uma conta excluída, com as regras atuais (W10 nos bloqueios;
 * nos contatos e pedidos, o lado do excluído já não existe). Uma gravação por
 * entrada, para uma negada não levar as outras.
 */
export function removeLeftoverEntry(
  list: LeftoverList,
  deletedUid: string,
): Promise<void> {
  const { uid } = requireUser();
  return update(ref(db), buildLeftoverCleanup(uid, list, deletedUid));
}
