import type { PendingTestimonial } from '../../lib/testimonials';

/** Depoimento novo ou editado esperando a minha aprovação (BR-SOC-013, FR-SOC-005). */
export type TestimonialNoticeEvent = {
  kind: 'testimonial';
  /** Eu: o toque abre Meus depoimentos em Pendentes. */
  ownerUid: string;
  authorUid: string;
  authorName: string;
  /** Do perfil público, quando o autor é um contato já escutado (D33). */
  authorPhoto?: string;
  /** "{nome} editou o depoimento" em vez de "Novo depoimento de {nome}". */
  isEdit: boolean;
  /** O autor tem marcador de exclusão conhecido nesta sessão: sem aviso. */
  isAuthorDeleted: boolean;
};

/**
 * Pendentes novos ou editados a partir de `testimonialsPending/me` (ao vivo).
 * A primeira lista vira a base (autor → `updatedAt`); depois, avisa o autor
 * que não estava nela ou cujo `updatedAt` subiu. Aprovar ou apagar não avisa.
 * `undefined` (ainda não chegou ou falhou): a próxima lista vira a base.
 */
export function createTestimonialNoticeTracker(ownerUid: string) {
  let seenUpdatedAt: Map<string, number> | null = null;

  return {
    next(
      pending: readonly PendingTestimonial[] | undefined,
      isDeleted: (uid: string) => boolean,
    ): TestimonialNoticeEvent[] {
      if (pending === undefined) {
        seenUpdatedAt = null;
        return [];
      }
      const previous = seenUpdatedAt;
      seenUpdatedAt = new Map(
        pending.map(testimonial => [testimonial.authorUid, testimonial.updatedAt]),
      );
      if (previous === null) {
        return [];
      }
      return [...pending]
        .sort(
          (firstTestimonial, secondTestimonial) =>
            firstTestimonial.updatedAt - secondTestimonial.updatedAt,
        )
        .filter(testimonial => {
          const seenAt = previous.get(testimonial.authorUid);
          return seenAt === undefined || testimonial.updatedAt > seenAt;
        })
        .map(testimonial => ({
          kind: 'testimonial',
          ownerUid,
          authorUid: testimonial.authorUid,
          authorName: testimonial.authorName,
          // Editar um aprovado o devolve aos pendentes com `wasApproved` (11A).
          isEdit:
            previous.has(testimonial.authorUid) || testimonial.wasApproved,
          isAuthorDeleted: isDeleted(testimonial.authorUid),
        }));
    },
  };
}
