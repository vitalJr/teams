// Visitantes recentes (STEP-SOC-08, FR-SOC-014, BR-SOC-010): leituras e
// gravações W44–W47 e A42 (docs/data-model/write-sets.md).
import {
  endAt,
  get,
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { mapWithConcurrency } from '../../lib/concurrency';
import { isPermissionDenied } from '../../lib/errors';
import type { Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import {
  buildMadeVisitsCleanup,
  buildShareVisitsWrite,
  buildStopSharingWrite,
  buildVisitorsCleanup,
  buildVisitWrite,
  isVisitDue,
  VISIT_RETENTION_MS,
  VISIT_SETTING_TIMEOUT_MS,
  VISITORS_LIST_LIMIT,
  type MadeVisit,
  type Visit,
} from '../../lib/visits';
import {
  parseShareVisits,
  parseVisitedAt,
  parseVisitedOwnerUids,
  parseVisits,
} from './visits.schema';

/** Leituras por id da limpeza do visitante em andamento ao mesmo tempo. */
const VISIT_READS_IN_FLIGHT = 20;

const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), VISIT_SETTING_TIMEOUT_MS);

/** A minha escolha "Compartilhar minhas visitas" (`visitSettings/me`), ao vivo. */
export function subscribeShareVisits(
  uid: string,
  onData: (shareVisits: boolean) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `visitSettings/${uid}`),
    snapshot => onData(parseShareVisits(snapshot.val())),
    onError,
  );
}

/** A42: as 20 visitas mais recentes ao meu perfil, ao vivo (só com o compartilhamento ligado). */
export function subscribeVisitors(
  uid: string,
  onData: (visits: Visit[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(
      ref(db, `visits/${uid}`),
      orderByChild('visitedAt'),
      limitToLast(VISITORS_LIST_LIMIT),
    ),
    snapshot => onData(parseVisits(snapshot.val())),
    onError,
  );
}

/** W45: ligar (depois da confirmação). */
export function shareVisits(uid: string): Promise<void> {
  return update(ref(db), buildShareVisitsWrite(uid, serverTimestamp()));
}

/** `socialOut/me/visits`: os perfis que visitei (W46, W47 e passo 2 do W30). */
export async function readMyVisitedOwnerUids(uid: string): Promise<string[]> {
  const snapshot = await readWithTimeout(`socialOut/${uid}/visits`);
  return parseVisitedOwnerUids(snapshot.val());
}

async function writeStopSharing(uid: string): Promise<void> {
  const visitedOwnerUids = await readMyVisitedOwnerUids(uid);
  await update(
    ref(db),
    buildStopSharingWrite({
      myUid: uid,
      visitedOwnerUids,
      timestamp: serverTimestamp(),
    }),
  );
}

/**
 * W46: desligar apaga as visitas que fiz e a minha lista numa operação.
 * Negado (uma visita nova chegou entre a leitura e a gravação): relê e
 * repete uma vez.
 */
export async function stopSharingVisits(uid: string): Promise<void> {
  try {
    await writeStopSharing(uid);
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
    await writeStopSharing(uid);
  }
}

/**
 * W44 ao abrir o perfil social de um contato: só com o meu compartilhamento
 * ligado e sem visita minha na última hora. As regras conferem o resto (o
 * dono também compartilha); negado ou sem conexão = nada gravado, em silêncio.
 */
export async function recordVisit({
  visitorUid,
  ownerUid,
  serverNow,
}: {
  visitorUid: string;
  ownerUid: string;
  serverNow: () => number;
}): Promise<void> {
  if (visitorUid === ownerUid) {
    return;
  }
  try {
    const settings = await readWithTimeout(`visitSettings/${visitorUid}`);
    if (!parseShareVisits(settings.val())) {
      return;
    }
    const previous = await readWithTimeout(`visits/${ownerUid}/${visitorUid}`);
    if (!isVisitDue(parseVisitedAt(previous.val()), serverNow())) {
      return;
    }
    await withTimeout(
      update(
        ref(db),
        buildVisitWrite({ visitorUid, ownerUid, timestamp: serverTimestamp() }),
      ),
      VISIT_SETTING_TIMEOUT_MS,
    );
  } catch {
    // W44: negado (o dono não compartilha, corrida na hora) é ignorado.
  }
}

/** W47 (dono): apaga da minha lista as visitas indicadas. */
export function removeVisitors(
  uid: string,
  visitorUids: readonly string[],
): Promise<void> {
  if (visitorUids.length === 0) {
    return Promise.resolve();
  }
  return update(ref(db), buildVisitorsCleanup(uid, visitorUids));
}

/** W47 (dono): apaga as visitas de mais de 30 dias da minha lista. */
export async function removeOldVisitors(uid: string, now: number): Promise<void> {
  const snapshot = await withTimeout(
    get(
      query(
        ref(db, `visits/${uid}`),
        orderByChild('visitedAt'),
        endAt(now - VISIT_RETENTION_MS),
      ),
    ),
    VISIT_SETTING_TIMEOUT_MS,
  );
  await removeVisitors(
    uid,
    parseVisits(snapshot.val()).map(visit => visit.visitorUid),
  );
}

/** Com o compartilhamento ligado? (lido no servidor). */
export async function readShareVisits(uid: string): Promise<boolean> {
  const snapshot = await readWithTimeout(`visitSettings/${uid}`);
  return parseShareVisits(snapshot.val());
}

/**
 * W47 (visitante): confere cada visita que fiz; as de mais de 30 dias saem
 * com a entrada, e as que não existem mais deixam só a entrada solta.
 */
export async function removeOldMadeVisits(uid: string, now: number): Promise<void> {
  const ownerUids = await readMyVisitedOwnerUids(uid);
  const madeVisits = await mapWithConcurrency<string, MadeVisit>(
    ownerUids,
    VISIT_READS_IN_FLIGHT,
    async ownerUid => {
      const snapshot = await readWithTimeout(`visits/${ownerUid}/${uid}`);
      return { ownerUid, visitedAt: parseVisitedAt(snapshot.val()) };
    },
  );
  const changes = buildMadeVisitsCleanup(uid, madeVisits, now);
  if (Object.keys(changes).length > 0) {
    await update(ref(db), changes);
  }
}
