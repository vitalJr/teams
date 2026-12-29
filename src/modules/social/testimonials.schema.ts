import { z } from 'zod';
import type {
  ApprovedTestimonial,
  PendingTestimonial,
} from '../../lib/testimonials';

// `testimonialsPending` e `testimonialsApproved` (data-model §3.4); o uid do
// autor vem da chave.
const BaseSchema = z.object({
  authorName: z.string(),
  text: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
});
const PendingSchema = BaseSchema.extend({ wasApproved: z.literal(true).optional() });
const ApprovedSchema = BaseSchema.extend({ approvedAt: z.number() });

export function parsePending(
  authorUid: string,
  value: unknown,
): PendingTestimonial | null {
  const parsed = PendingSchema.safeParse(value);
  return parsed.success
    ? {
        authorUid,
        authorName: parsed.data.authorName,
        text: parsed.data.text,
        createdAt: parsed.data.createdAt,
        updatedAt: parsed.data.updatedAt,
        wasApproved: parsed.data.wasApproved === true,
      }
    : null;
}

export function parseApproved(
  authorUid: string,
  value: unknown,
): ApprovedTestimonial | null {
  const parsed = ApprovedSchema.safeParse(value);
  return parsed.success ? { authorUid, ...parsed.data } : null;
}

/** Um nó `{ [autor]: depoimento }` como lista; itens fora do formato ficam de fora. */
export function parseTestimonialList<T>(
  value: unknown,
  parseOne: (authorUid: string, item: unknown) => T | null,
): T[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([authorUid, item]) => {
    const testimonial = parseOne(authorUid, item);
    return testimonial === null ? [] : [testimonial];
  });
}
