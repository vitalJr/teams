import { get, onValue, ref, serverTimestamp, update } from 'firebase/database';
import { db } from '../../config/firebase';
import type { Unsubscribe } from '../../lib/realtime';
import {
  buildTestimonialApproval,
  buildTestimonialDeletion,
  buildTestimonialWrite,
  myTestimonialFrom,
  TESTIMONIAL_WRITE_TIMEOUT_MS,
  type ApprovedTestimonial,
  type MyTestimonial,
  type PendingTestimonial,
} from '../../lib/testimonials';
import { withTimeout } from '../../lib/timeout';
import {
  parseApproved,
  parsePending,
  parseTestimonialList,
} from './testimonials.schema';

/** Leitura antes de gravar ou depois de uma recusa; sem conexão desiste. */
export const TESTIMONIAL_READ_TIMEOUT_MS = 10000;

const pendingPath = (ownerUid: string, authorUid: string) =>
  `testimonialsPending/${ownerUid}/${authorUid}`;
const approvedPath = (ownerUid: string, authorUid: string) =>
  `testimonialsApproved/${ownerUid}/${authorUid}`;

/** A33 (dono): os meus pendentes, ao vivo (número de pendentes, S-SOC-9). */
export function subscribePendingTestimonials(
  ownerUid: string,
  onData: (testimonials: PendingTestimonial[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `testimonialsPending/${ownerUid}`),
    snapshot => onData(parseTestimonialList(snapshot.val(), parsePending)),
    onError,
  );
}

/** A33 (contatos e dono): os aprovados de `ownerUid`, ao vivo (≤ 1 por pessoa). */
export function subscribeApprovedTestimonials(
  ownerUid: string,
  onData: (testimonials: ApprovedTestimonial[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `testimonialsApproved/${ownerUid}`),
    snapshot => onData(parseTestimonialList(snapshot.val(), parseApproved)),
    onError,
  );
}

/** A33 (autor): o meu pendente e o meu aprovado no perfil de `ownerUid`, por id. */
export function subscribeMyTestimonial(
  ownerUid: string,
  myUid: string,
  onData: (testimonial: MyTestimonial) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let pending: PendingTestimonial | null | undefined;
  let approved: ApprovedTestimonial | null | undefined;
  const emit = () => {
    if (pending !== undefined && approved !== undefined) {
      onData(myTestimonialFrom(pending, approved));
    }
  };
  const stopPending = onValue(
    ref(db, pendingPath(ownerUid, myUid)),
    snapshot => {
      pending = parsePending(myUid, snapshot.val());
      emit();
    },
    onError,
  );
  const stopApproved = onValue(
    ref(db, approvedPath(ownerUid, myUid)),
    snapshot => {
      approved = parseApproved(myUid, snapshot.val());
      emit();
    },
    onError,
  );
  return () => {
    stopPending();
    stopApproved();
  };
}

/** O meu depoimento no perfil de `ownerUid`, lido agora (antes do W35). */
export async function readMyTestimonial(
  ownerUid: string,
  myUid: string,
): Promise<MyTestimonial> {
  const [pendingSnapshot, approvedSnapshot] = await withTimeout(
    Promise.all([
      get(ref(db, pendingPath(ownerUid, myUid))),
      get(ref(db, approvedPath(ownerUid, myUid))),
    ]),
    TESTIMONIAL_READ_TIMEOUT_MS,
  );
  return myTestimonialFrom(
    parsePending(myUid, pendingSnapshot.val()),
    parseApproved(myUid, approvedSnapshot.val()),
  );
}

/**
 * W35: lê o meu depoimento atual e grava numa operação (o `createdAt` e o
 * `wasApproved` dependem do que existe). Passar de 15 s rejeita com
 * `TimeoutError`.
 */
export async function writeTestimonial({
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
  const current = await readMyTestimonial(ownerUid, authorUid);
  await withTimeout(
    update(
      ref(db),
      buildTestimonialWrite({
        authorUid,
        authorName,
        ownerUid,
        text,
        current,
        timestamp: serverTimestamp(),
      }),
    ),
    TESTIMONIAL_WRITE_TIMEOUT_MS,
  );
}

/** W36 com o pendente que está na tela. */
export function approveTestimonial(
  ownerUid: string,
  pending: PendingTestimonial,
): Promise<void> {
  return withTimeout(
    update(
      ref(db),
      buildTestimonialApproval(ownerUid, pending, serverTimestamp()),
    ),
    TESTIMONIAL_WRITE_TIMEOUT_MS,
  );
}

/** O pendente de `authorUid` agora (para explicar uma aprovação negada). */
export async function readPendingTestimonial(
  ownerUid: string,
  authorUid: string,
): Promise<PendingTestimonial | null> {
  const snapshot = await withTimeout(
    get(ref(db, pendingPath(ownerUid, authorUid))),
    TESTIMONIAL_READ_TIMEOUT_MS,
  );
  return parsePending(authorUid, snapshot.val());
}

/** W37: dono ou autor. Já apagado pelo outro passa sem efeito. */
export function deleteTestimonial(input: {
  myUid: string;
  ownerUid: string;
  authorUid: string;
}): Promise<void> {
  return withTimeout(
    update(ref(db), buildTestimonialDeletion(input)),
    TESTIMONIAL_WRITE_TIMEOUT_MS,
  );
}
