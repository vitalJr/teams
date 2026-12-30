// Denúncia (STEP-SOC-09, FR-SOC-015, BR-SOC-011): a gravação W48 e as
// leituras do W30 (docs/data-model/write-sets.md). Nenhuma denúncia é lida
// pelo app: só a minha entrada em `socialOut/me/reports` (rules-design §38.2).
import { get, push, ref, serverTimestamp, update } from 'firebase/database';
import { db } from '../../config/firebase';
import {
  buildReportWrite,
  REPORT_TIMEOUT_MS,
  reportContentKey,
  type MyReportRef,
  type ReportReason,
  type ReportTarget,
} from '../../lib/reports';
import { withTimeout } from '../../lib/timeout';
import { buildBlockUpdate, type BlockTarget } from '../contacts/contacts.service';
import { loadPostPreview } from './post-images';
import { parseMyReports } from './reports.schema';

/** Prazo das leituras de conferência e do passo 2 do W30. */
export const REPORT_READ_TIMEOUT_MS = 10000;

const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), REPORT_READ_TIMEOUT_MS);

/**
 * W48: a denúncia (duas metades + `socialOut`) e, com `blockCopy`, o W9
 * inteiro na mesma operação. A cópia da prévia vem do cache do aparelho ou
 * do banco (BR-SOC-018): a regra a compara com `postPreviews`.
 */
export async function writeReport({
  reporterUid,
  target,
  reason,
  blockCopy,
}: {
  reporterUid: string;
  target: ReportTarget;
  reason: ReportReason;
  /** Cópia para a lista de bloqueados; `null` quando o autor já está bloqueado. */
  blockCopy: BlockTarget | null;
}): Promise<void> {
  const preview =
    target.contentType === 'post' && target.hasPhoto === true
      ? await loadPostPreview(target.authorUid, target.contentId, true)
      : undefined;
  const reportId = push(ref(db, `reports/${target.authorUid}`)).key;
  if (reportId === null) {
    throw new Error('Não foi possível gerar o id da denúncia.');
  }
  const changes = {
    ...(blockCopy === null ? {} : buildBlockUpdate(reporterUid, blockCopy)),
    ...buildReportWrite({
      reporterUid,
      reportId,
      target,
      reason,
      preview,
      timestamp: serverTimestamp(),
    }),
  };
  await withTimeout(update(ref(db), changes), REPORT_TIMEOUT_MS);
}

/** Já denunciei este conteúdo? (a minha entrada em `socialOut/me/reports`). */
export async function readHasReported(
  reporterUid: string,
  target: Pick<ReportTarget, 'contentType' | 'ownerUid' | 'contentId'>,
): Promise<boolean> {
  const key = reportContentKey(target.contentType, target.ownerUid, target.contentId);
  const snapshot = await readWithTimeout(`socialOut/${reporterUid}/reports/${key}`);
  return snapshot.exists();
}

/** Eu já bloqueei `authorUid`? (lido no servidor, depois de uma negação). */
export async function readHasBlocked(
  reporterUid: string,
  authorUid: string,
): Promise<boolean> {
  const snapshot = await readWithTimeout(`blocks/${reporterUid}/${authorUid}`);
  return snapshot.exists();
}

/** `socialOut/me/reports` lido no servidor (passo 2 do W30). */
export async function readMyReports(uid: string): Promise<MyReportRef[]> {
  const snapshot = await readWithTimeout(`socialOut/${uid}/reports`);
  return parseMyReports(snapshot.val());
}
