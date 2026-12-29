import {
  endAt,
  get,
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { parseList, type Unsubscribe } from '../../lib/realtime';
import {
  buildScrapDeletion,
  buildScrapWrite,
  SCRAP_PAGE_SIZE,
  SCRAP_WRITE_TIMEOUT_MS,
  type Scrap,
} from '../../lib/scraps';
import { withTimeout } from '../../lib/timeout';
import { ScrapSchema } from './scraps.schema';

/** Leitura de uma página antiga ou da marca de intervalo; sem conexão desiste. */
export const SCRAP_READ_TIMEOUT_MS = 10000;

const scrapsRef = (ownerUid: string) => ref(db, `scraps/${ownerUid}`);

/**
 * A32: os `limit` recados mais recentes de `ownerUid`, ao vivo (a regra
 * exige `orderByChild('createdAt')` e no máximo 50). As regras cancelam o
 * listener quando o acesso acaba (BR-SOC-001).
 */
export function subscribeLatestScraps(
  ownerUid: string,
  limit: number,
  onData: (scraps: Scrap[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(scrapsRef(ownerUid), orderByChild('createdAt'), limitToLast(limit)),
    snapshot => onData(parseList(snapshot, ScrapSchema)),
    onError,
  );
}

/** "Ver mais": os 20 anteriores ao `cursor` (o mais antigo já na tela). */
export async function readOlderScraps(
  ownerUid: string,
  cursor: Scrap,
): Promise<Scrap[]> {
  const snapshot = await withTimeout(
    get(
      query(
        scrapsRef(ownerUid),
        orderByChild('createdAt'),
        endAt(cursor.createdAt, cursor.id),
        limitToLast(SCRAP_PAGE_SIZE + 1),
      ),
    ),
    SCRAP_READ_TIMEOUT_MS,
  );
  return parseList(snapshot, ScrapSchema).filter(
    scrap => scrap.id !== cursor.id,
  );
}

/**
 * W33 numa operação. Quem chama confere a conexão antes (S-SOC-13); passar
 * de 15 s rejeita com `TimeoutError`.
 */
export function sendScrap({
  authorUid,
  authorName,
  ownerUid,
  text,
}: {
  authorUid: string;
  authorName: string;
  ownerUid: string;
  text: string;
}): Promise<void> {
  const scrapId = push(scrapsRef(ownerUid)).key;
  if (scrapId === null) {
    return Promise.reject(new Error('Chave do recado não gerada.'));
  }
  return withTimeout(
    update(
      ref(db),
      buildScrapWrite({
        authorUid,
        authorName,
        ownerUid,
        scrapId,
        text,
        timestamp: serverTimestamp(),
      }),
    ),
    SCRAP_WRITE_TIMEOUT_MS,
  );
}

/** Horário do servidor do meu último recado (`socialRate/me/scrap/at`), ou `null`. */
export async function readMyLastScrapAt(uid: string): Promise<number | null> {
  const snapshot = await withTimeout(
    get(ref(db, `socialRate/${uid}/scrap/at`)),
    SCRAP_READ_TIMEOUT_MS,
  );
  const value: unknown = snapshot.val();
  return typeof value === 'number' ? value : null;
}

/** W34: dono ou autor. Recado já apagado pelo outro passa sem efeito. */
export function deleteScrap(input: {
  myUid: string;
  ownerUid: string;
  authorUid: string;
  scrapId: string;
}): Promise<void> {
  return withTimeout(
    update(ref(db), buildScrapDeletion(input)),
    SCRAP_WRITE_TIMEOUT_MS,
  );
}
