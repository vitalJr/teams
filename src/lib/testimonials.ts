// Depoimentos (STEP-SOC-03, FR-SOC-005, FR-SOC-006, BR-SOC-004, write-sets
// W35–W37): regras puras das gravações, das listas e dos textos.

/** Um depoimento pendente (`testimonialsPending/{dono}/{autor}`). */
export type PendingTestimonial = {
  /** A chave: um depoimento por autor por perfil. */
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: number;
  updatedAt: number;
  /** Já foi aprovado e o autor editou: marca "Editado" (data-model §3.4). */
  wasApproved: boolean;
};

/** Um depoimento aprovado (`testimonialsApproved/{dono}/{autor}`). */
export type ApprovedTestimonial = Omit<PendingTestimonial, 'wasApproved'> & {
  approvedAt: number;
};

/** O meu depoimento num perfil, lido por id (A33). */
export type MyTestimonial =
  | { state: 'none' }
  | { state: 'pending'; testimonial: PendingTestimonial }
  | { state: 'approved'; testimonial: ApprovedTestimonial };

export type TestimonialsSegment = 'approved' | 'pending';

/** Limite do texto (BR-SOC-004). */
export const TESTIMONIAL_MAX_LENGTH = 1000;
/** Prazo do envio, da aprovação e da exclusão (§9 dos requisitos sociais). */
export const TESTIMONIAL_WRITE_TIMEOUT_MS = 15000;
/** O contador aparece a partir de 90% do limite (design social §4). */
const COUNTER_FROM = 0.9;

export const TESTIMONIALS_CARD_TITLE = 'Depoimentos';
export const MY_TESTIMONIALS_TITLE = 'Meus depoimentos';
export const NO_TESTIMONIALS_TEXT = 'Nenhum depoimento ainda';
export const NO_PENDING_TEXT = 'Nenhum depoimento pendente.';
export const WRITE_TESTIMONIAL_LABEL = 'Escrever depoimento';
export const EDIT_MY_TESTIMONIAL_LABEL = 'Editar meu depoimento';
export const WRITE_TESTIMONIAL_TITLE = 'Escrever depoimento';
export const EDIT_TESTIMONIAL_TITLE = 'Editar depoimento';
export const SEE_ALL_TESTIMONIALS_LABEL = 'Ver todos';
export const APPROVE_LABEL = 'Aprovar';
export const DELETE_LABEL = 'Apagar';
export const DELETE_TESTIMONIAL_LABEL = 'Apagar depoimento';
export const APPROVED_SEGMENT_LABEL = 'Aprovados';
export const EDITED_TAG = 'Editado';
export const AWAITING_APPROVAL_TAG = 'Aguardando aprovação';
export const OWN_AUTHOR_LABEL = 'Você';
export const TESTIMONIAL_APPROVED_MESSAGE = 'Depoimento aprovado.';
export const TESTIMONIAL_DELETED_MESSAGE = 'Depoimento apagado.';
export const TESTIMONIAL_GONE_MESSAGE = 'Este depoimento não existe mais.';
export const TESTIMONIAL_CHANGED_MESSAGE =
  'Este depoimento foi alterado. Confira de novo.';
export const TESTIMONIAL_APPROVE_FAILED_MESSAGE =
  'Não foi possível aprovar o depoimento. Tente de novo.';
export const TESTIMONIAL_DELETE_FAILED_MESSAGE =
  'Não foi possível apagar o depoimento. Tente de novo.';
export const TESTIMONIAL_SEND_FAILED_MESSAGE =
  'Não foi possível enviar o depoimento.';
export const TESTIMONIAL_SEND_TIMEOUT_MESSAGE =
  'Não foi possível enviar o depoimento. Tente de novo.';
export const TESTIMONIAL_SAVE_TIMEOUT_MESSAGE =
  'Não foi possível salvar o depoimento. Tente de novo.';
export const DELETE_OWN_TESTIMONIAL_MESSAGE =
  'Some para todos. Não é possível desfazer.';

export const pendingSegmentLabel = (count: number) => `Pendentes (${count})`;
export const pendingTagText = (count: number) =>
  count === 1 ? '1 pendente' : `${count} pendentes`;
/** Lido com o número de depoimentos pendentes (aba Novidades e "Meu perfil", S-SOC-9). */
export const pendingCountAccessibilityText = (count: number) =>
  count === 1 ? '1 depoimento pendente' : `${count} depoimentos pendentes`;
export const testimonialsTitle = (ownerName: string) =>
  `Depoimentos de ${ownerName}`;
export const testimonialRecipientTitle = (ownerName: string) =>
  `Para ${ownerName}`;
// "dele(a)" do design trocado pelo nome: o app não sabe o gênero.
export const recipientHint = (ownerName: string) =>
  `Aparece no perfil de ${ownerName} depois que for aprovado.`;
export const editWarningText = (ownerName: string) =>
  `Ao salvar, o depoimento sai do perfil de ${ownerName} até ${ownerName} aprovar de novo.`;
export const awaitingApprovalText = (ownerName: string) =>
  `Seu depoimento aparece para os contatos de ${ownerName} depois que ${ownerName} aprovar.`;
export const testimonialSentMessage = (ownerName: string) =>
  `Depoimento enviado. Ele aparece depois que ${ownerName} aprovar.`;
export const deleteByOwnerMessage = (authorName: string) =>
  `O depoimento some e ${authorName} poderá escrever outro.`;
export const newTestimonialAnnouncement = (authorName: string) =>
  `Novo depoimento de ${authorName}`;

/**
 * W35: escrever ou editar. `createdAt` fica o do primeiro envio (pendente ou
 * aprovado lido antes); editar um aprovado o apaga e grava o pendente com
 * `wasApproved` (11A), que continua nas edições seguintes do mesmo pendente.
 */
export function buildTestimonialWrite({
  authorUid,
  authorName,
  ownerUid,
  text,
  current,
  timestamp,
}: {
  authorUid: string;
  authorName: string;
  ownerUid: string;
  text: string;
  current: MyTestimonial;
  timestamp: object;
}): Record<string, unknown> {
  const wasApproved =
    current.state === 'approved' ||
    (current.state === 'pending' && current.testimonial.wasApproved);
  const changes: Record<string, unknown> = {
    [`testimonialsPending/${ownerUid}/${authorUid}`]: {
      authorName,
      text: text.trim(),
      createdAt:
        current.state === 'none' ? timestamp : current.testimonial.createdAt,
      updatedAt: timestamp,
      ...(wasApproved ? { wasApproved: true } : {}),
    },
    [`socialOut/${authorUid}/testimonials/${ownerUid}`]: true,
  };
  if (current.state === 'approved') {
    changes[`testimonialsApproved/${ownerUid}/${authorUid}`] = null;
  }
  return changes;
}

/** W36: move o pendente que está na tela para os aprovados (sem `wasApproved`). */
export function buildTestimonialApproval(
  ownerUid: string,
  pending: PendingTestimonial,
  timestamp: object,
): Record<string, unknown> {
  return {
    [`testimonialsApproved/${ownerUid}/${pending.authorUid}`]: {
      authorName: pending.authorName,
      text: pending.text,
      createdAt: pending.createdAt,
      updatedAt: pending.updatedAt,
      approvedAt: timestamp,
    },
    [`testimonialsPending/${ownerUid}/${pending.authorUid}`]: null,
  };
}

/**
 * W37: o dono apaga o depoimento (a entrada do autor fica solta); o autor
 * apaga o pendente, o aprovado e a própria entrada de `socialOut`.
 */
export function buildTestimonialDeletion({
  myUid,
  ownerUid,
  authorUid,
}: {
  myUid: string;
  ownerUid: string;
  authorUid: string;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`testimonialsPending/${ownerUid}/${authorUid}`]: null,
    [`testimonialsApproved/${ownerUid}/${authorUid}`]: null,
  };
  if (myUid === authorUid) {
    changes[`socialOut/${myUid}/testimonials/${ownerUid}`] = null;
  }
  return changes;
}

/** "Enviar"/"Salvar" desativado com o texto vazio ou só com espaços. */
export const canSendTestimonial = (text: string): boolean => text.trim() !== '';

/** Contador do campo a partir de 90% do limite, ou `null`. */
export function testimonialCounterText(text: string): string | null {
  return text.length >= TESTIMONIAL_MAX_LENGTH * COUNTER_FROM
    ? `${text.length}/${TESTIMONIAL_MAX_LENGTH}`
    : null;
}

/** Aprovados: aprovados mais recentemente primeiro (BR-SOC-004). */
export const sortApproved = (
  testimonials: readonly ApprovedTestimonial[],
): ApprovedTestimonial[] =>
  [...testimonials].sort(
    (firstTestimonial, secondTestimonial) =>
      secondTestimonial.approvedAt - firstTestimonial.approvedAt,
  );

/** Pendentes: o último escrito ou editado no topo (design social §4). */
export const sortPending = (
  testimonials: readonly PendingTestimonial[],
): PendingTestimonial[] =>
  [...testimonials].sort(
    (firstTestimonial, secondTestimonial) =>
      secondTestimonial.updatedAt - firstTestimonial.updatedAt,
  );

/**
 * Sem os autores que eu bloqueei ou com conta excluída (BR-SOC-012, Q-DM-19
 * = A): quem me bloqueou continua aparecendo, o app não sabe.
 */
export const withoutHiddenAuthors = <T extends { authorUid: string }>(
  testimonials: readonly T[],
  hiddenAuthorIds: ReadonlySet<string>,
): T[] =>
  testimonials.filter(
    testimonial => !hiddenAuthorIds.has(testimonial.authorUid),
  );

/** O mais recente `updatedAt` de uma lista, ou `null` vazia. */
export const newestUpdatedAt = (
  testimonials: readonly { updatedAt: number }[],
): number | null =>
  testimonials.reduce<number | null>(
    (newest, testimonial) =>
      newest === null || testimonial.updatedAt > newest
        ? testimonial.updatedAt
        : newest,
    null,
  );

/**
 * Pendentes que chegaram ou mudaram ao vivo depois da primeira carga (tag
 * "Novo", BR-SOC-013): os com `updatedAt` acima do maior da primeira carga.
 */
export function arrivedTestimonialIds(
  pending: readonly PendingTestimonial[],
  newestAtFirstLoad: number | null,
): Set<string> {
  if (newestAtFirstLoad === null) {
    return new Set();
  }
  return new Set(
    pending
      .filter(testimonial => testimonial.updatedAt > newestAtFirstLoad)
      .map(testimonial => testimonial.authorUid),
  );
}

/** O meu depoimento num perfil, a partir das duas leituras por id. */
export function myTestimonialFrom(
  pending: PendingTestimonial | null,
  approved: ApprovedTestimonial | null,
): MyTestimonial {
  if (pending !== null) {
    return { state: 'pending', testimonial: pending };
  }
  if (approved !== null) {
    return { state: 'approved', testimonial: approved };
  }
  return { state: 'none' };
}

/** Leitura do leitor de tela de um depoimento (design social §10). */
export function testimonialAccessibilityLabel({
  authorName,
  dateText,
  text,
  isPending,
}: {
  authorName: string;
  dateText: string;
  text: string;
  isPending: boolean;
}): string {
  const status = isPending ? ', aguardando aprovação' : '';
  return `Depoimento de ${authorName}${status}, ${dateText}: ${text}`;
}
