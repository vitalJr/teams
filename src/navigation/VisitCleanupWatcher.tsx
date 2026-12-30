import { useVisitCleanup } from '../hooks/useVisitCleanup';

/** Limpeza tardia das visitas a cada abertura do app (W47). Não desenha nada. */
export function VisitCleanupWatcher({ uid }: { uid: string }) {
  useVisitCleanup(uid);
  return null;
}
