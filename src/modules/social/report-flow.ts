// Denunciar (FR-SOC-015, BR-SOC-011, W48): conferências antes de gravar e a
// tradução das recusas nos textos do design social (SOC-09).
import { isPermissionDenied, OFFLINE_MESSAGE } from '../../lib/errors';
import {
  REPORT_FAILED_MESSAGE,
  type ReportReason,
  type ReportTarget,
} from '../../lib/reports';
import { blockUser, type BlockTarget } from '../contacts/contacts.service';
import { readHasBlocked, readHasReported, writeReport } from './reports.service';

export type ReportResult =
  | { status: 'sent'; didBlock: boolean }
  | { status: 'alreadyReported'; didBlock: boolean }
  | { status: 'failed'; message: string };

type ReportInput = {
  isConnected: boolean;
  reporterUid: string;
  target: ReportTarget;
  reason: ReportReason;
  blockCopy: BlockTarget;
  isAuthorBlocked: boolean;
};

const failed = (message: string): ReportResult => ({ status: 'failed', message });

/**
 * Já denunciei este conteúdo (Q-SOC-11 = A): nenhuma denúncia nova nem
 * cópia. Autor desbloqueado depois → só o W9; ainda bloqueado → nada.
 */
async function blockAgainIfNeeded({
  reporterUid,
  target,
  blockCopy,
}: ReportInput): Promise<ReportResult> {
  if (await readHasBlocked(reporterUid, target.authorUid)) {
    return { status: 'alreadyReported', didBlock: false };
  }
  await blockUser(blockCopy);
  return { status: 'alreadyReported', didBlock: true };
}

/**
 * W48 com o bloqueio (W9) quando o autor ainda não está bloqueado. Sem
 * conexão, nada é gravado. O app lê antes se já denunciei (write-sets W48,
 * "Já denunciado"). Uma negação pode ser a mesma situação (entrada criada
 * por outro aparelho) ou o bloqueio que chegou por outro aparelho: grava de
 * novo sem o W9, uma vez.
 */
export async function sendReportWithChecks(input: ReportInput): Promise<ReportResult> {
  const { isConnected, reporterUid, target, reason, blockCopy, isAuthorBlocked } = input;
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  try {
    if (await readHasReported(reporterUid, target)) {
      return await blockAgainIfNeeded(input);
    }
    await writeReport({
      reporterUid,
      target,
      reason,
      blockCopy: isAuthorBlocked ? null : blockCopy,
    });
    return { status: 'sent', didBlock: !isAuthorBlocked };
  } catch (error) {
    if (!isPermissionDenied(error)) {
      return failed(REPORT_FAILED_MESSAGE);
    }
  }
  try {
    if (await readHasReported(reporterUid, target)) {
      return await blockAgainIfNeeded(input);
    }
    if (isAuthorBlocked || !(await readHasBlocked(reporterUid, target.authorUid))) {
      return failed(REPORT_FAILED_MESSAGE);
    }
    await writeReport({ reporterUid, target, reason, blockCopy: null });
    return { status: 'sent', didBlock: false };
  } catch {
    return failed(REPORT_FAILED_MESSAGE);
  }
}
