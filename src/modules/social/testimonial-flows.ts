// Escrever, editar e aprovar depoimentos (FR-SOC-005, FR-SOC-006, W35, W36):
// conferências antes de gravar e a tradução das recusas nos textos do design.

import { isPermissionDenied, OFFLINE_MESSAGE, toUserMessage } from '../../lib/errors';
import {
  TESTIMONIAL_APPROVE_FAILED_MESSAGE,
  TESTIMONIAL_CHANGED_MESSAGE,
  TESTIMONIAL_GONE_MESSAGE,
  TESTIMONIAL_SAVE_TIMEOUT_MESSAGE,
  TESTIMONIAL_SEND_FAILED_MESSAGE,
  TESTIMONIAL_SEND_TIMEOUT_MESSAGE,
  type PendingTestimonial,
} from '../../lib/testimonials';
import { TimeoutError } from '../../lib/timeout';
import { getMyProfile, retryIfMyNameWasStale } from '../auth/auth.service';
import {
  approveTestimonial,
  readPendingTestimonial,
  writeTestimonial,
} from './testimonials.service';

export type FlowResult = { status: 'done' } | { status: 'failed'; message: string };

const DONE: FlowResult = { status: 'done' };
const failed = (message: string): FlowResult => ({ status: 'failed', message });

/**
 * W35. Uma negação pode ser o meu nome velho no cache (a regra compara
 * `authorName` com `users/me/name`) ou o estado que mudou no meio (o dono
 * aprovou enquanto eu editava): tenta de novo uma vez, relendo o atual.
 * Negado de novo = acesso perdido (bloqueio ou remoção no meio).
 */
export async function saveTestimonialWithChecks({
  isConnected,
  isEdit,
  authorUid,
  ownerUid,
  text,
}: {
  isConnected: boolean;
  isEdit: boolean;
  authorUid: string;
  ownerUid: string;
  text: string;
}): Promise<FlowResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  const write = (authorName: string) =>
    writeTestimonial({ authorUid, authorName, ownerUid, text });
  try {
    const profile = await getMyProfile();
    try {
      await write(profile.name);
    } catch (error) {
      if (!isPermissionDenied(error)) {
        throw error;
      }
      try {
        await retryIfMyNameWasStale(error, profile, fresh => write(fresh.name));
      } catch (retryError) {
        if (!isPermissionDenied(retryError)) {
          throw retryError;
        }
        await write(profile.name);
      }
    }
  } catch (error) {
    if (error instanceof TimeoutError) {
      return failed(
        isEdit ? TESTIMONIAL_SAVE_TIMEOUT_MESSAGE : TESTIMONIAL_SEND_TIMEOUT_MESSAGE,
      );
    }
    return failed(
      isPermissionDenied(error)
        ? TESTIMONIAL_SEND_FAILED_MESSAGE
        : toUserMessage(error),
    );
  }
  return DONE;
}

/** Aprovação negada: o pendente sumiu, mudou, ou outra razão (ex.: bloqueio). */
async function deniedApprovalMessage(
  ownerUid: string,
  shown: PendingTestimonial,
): Promise<string> {
  try {
    const current = await readPendingTestimonial(ownerUid, shown.authorUid);
    if (current === null) {
      return TESTIMONIAL_GONE_MESSAGE;
    }
    return current.text !== shown.text || current.updatedAt !== shown.updatedAt
      ? TESTIMONIAL_CHANGED_MESSAGE
      : TESTIMONIAL_APPROVE_FAILED_MESSAGE;
  } catch {
    return TESTIMONIAL_APPROVE_FAILED_MESSAGE;
  }
}

/**
 * W36 com o pendente que está na tela. Editado no meio → "foi alterado"
 * (a lista ao vivo já mostra o texto novo); apagado → "não existe mais".
 */
export async function approveTestimonialWithChecks({
  isConnected,
  ownerUid,
  pending,
}: {
  isConnected: boolean;
  ownerUid: string;
  pending: PendingTestimonial;
}): Promise<FlowResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  try {
    await approveTestimonial(ownerUid, pending);
  } catch (error) {
    if (isPermissionDenied(error)) {
      return failed(await deniedApprovalMessage(ownerUid, pending));
    }
    return failed(TESTIMONIAL_APPROVE_FAILED_MESSAGE);
  }
  return DONE;
}
