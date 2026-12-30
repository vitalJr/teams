import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { MADE_VISITS_CLEANUP_INTERVAL_MS } from '../lib/visits';
import {
  readShareVisits,
  removeOldMadeVisits,
  removeOldVisitors,
} from '../modules/social/visits.service';

/** Quando o visitante conferiu as próprias visitas pela última vez (W47). */
export const madeVisitsCleanupKey = (uid: string) =>
  `teams.visits.madeCleanupAt.${uid}`;

/**
 * W47 ao abrir o app (sem TTL no RTDB): o dono apaga da própria lista as
 * visitas de mais de 30 dias, se compartilha; o visitante confere as que fez
 * uma vez por dia. Falhas ficam para a próxima abertura.
 */
export async function runVisitCleanup(uid: string, now: number): Promise<void> {
  try {
    if (await readShareVisits(uid)) {
      await removeOldVisitors(uid, now);
    }
    const lastRun = Number(await AsyncStorage.getItem(madeVisitsCleanupKey(uid)));
    if (Number.isFinite(lastRun) && now - lastRun < MADE_VISITS_CLEANUP_INTERVAL_MS) {
      return;
    }
    await removeOldMadeVisits(uid, now);
    await AsyncStorage.setItem(madeVisitsCleanupKey(uid), String(now));
  } catch {
    // Limpeza tardia: sem conexão ou negada, tenta de novo na próxima abertura.
  }
}

/** Liga a limpeza das visitas à sessão logada, uma vez por abertura. */
export function useVisitCleanup(uid: string): void {
  useEffect(() => {
    runVisitCleanup(uid, Date.now());
  }, [uid]);
}
