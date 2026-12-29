// Envio de recado (FR-SOC-003, BR-SOC-003, W33): conferências antes de gravar
// e a tradução das recusas nos textos do design social (§4).

import { isPermissionDenied, OFFLINE_MESSAGE, toUserMessage } from '../../lib/errors';
import {
  isWithinScrapInterval,
  SCRAP_COOLDOWN_MESSAGE,
  SCRAP_SEND_FAILED_MESSAGE,
  SCRAP_SEND_TIMEOUT_MESSAGE,
} from '../../lib/scraps';
import { TimeoutError } from '../../lib/timeout';
import { getMyProfile, retryIfMyNameWasStale } from '../auth/auth.service';
import { readMyLastScrapAt, sendScrap } from './scraps.service';

export type ScrapSendResult =
  | { status: 'sent' }
  | { status: 'failed'; message: string };

// Último envio desta sessão (horário do servidor estimado), por autor: o
// intervalo é avisado sem ida ao banco (como o D51 nas mensagens).
const lastSentAtByAuthor = new Map<string, number>();

/** Só para os testes: esquece os envios da sessão. */
export function forgetScrapSendsForTests(): void {
  lastSentAtByAuthor.clear();
}

const failed = (message: string): ScrapSendResult => ({
  status: 'failed',
  message,
});

/** A regra negou: intervalo (marca `socialRate` recente) ou acesso perdido (bloqueio no meio). */
async function deniedMessage(
  authorUid: string,
  serverNow: () => number,
): Promise<string> {
  try {
    const lastSentAt = await readMyLastScrapAt(authorUid);
    return isWithinScrapInterval(lastSentAt, serverNow())
      ? SCRAP_COOLDOWN_MESSAGE
      : SCRAP_SEND_FAILED_MESSAGE;
  } catch {
    return SCRAP_SEND_FAILED_MESSAGE;
  }
}

function failureMessage(error: unknown): string {
  if (error instanceof TimeoutError) {
    return SCRAP_SEND_TIMEOUT_MESSAGE;
  }
  if (isPermissionDenied(error)) {
    return SCRAP_SEND_FAILED_MESSAGE;
  }
  return toUserMessage(error);
}

/**
 * Sem conexão ou dentro dos 10 s desta sessão, não grava nada. Numa negação,
 * confere a marca de intervalo e tenta de novo uma vez se o meu nome do
 * cache estava velho (a regra compara `authorName` com `users/me/name`).
 */
export async function sendScrapWithChecks({
  isConnected,
  serverNow,
  authorUid,
  ownerUid,
  text,
}: {
  isConnected: boolean;
  serverNow: () => number;
  authorUid: string;
  ownerUid: string;
  text: string;
}): Promise<ScrapSendResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  if (
    isWithinScrapInterval(lastSentAtByAuthor.get(authorUid) ?? null, serverNow())
  ) {
    return failed(SCRAP_COOLDOWN_MESSAGE);
  }
  const write = (authorName: string) =>
    sendScrap({ authorUid, authorName, ownerUid, text });
  try {
    const profile = await getMyProfile();
    try {
      await write(profile.name);
    } catch (error) {
      if (!isPermissionDenied(error)) {
        throw error;
      }
      const message = await deniedMessage(authorUid, serverNow);
      if (message === SCRAP_COOLDOWN_MESSAGE) {
        return failed(message);
      }
      await retryIfMyNameWasStale(error, profile, fresh => write(fresh.name));
    }
  } catch (error) {
    return failed(failureMessage(error));
  }
  lastSentAtByAuthor.set(authorUid, serverNow());
  return { status: 'sent' };
}
