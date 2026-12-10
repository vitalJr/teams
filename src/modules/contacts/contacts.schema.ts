import { z } from 'zod';
import type { WithId } from '../../lib/realtime';

/** `/contacts/{uid}/{contactUid}` — o id do item é o uid do contato. */
export const ContactSchema = z.object({
  name: z.string(),
  email: z.string(),
  createdAt: z.number(),
});
export type Contact = WithId<z.infer<typeof ContactSchema>>;

/** `/contactRequests/{toUid}/{fromUid}` — o id do item é o uid de quem pediu. */
export const ContactRequestSchema = z.object({
  name: z.string(),
  email: z.string(),
  createdAt: z.number(),
});
export type ContactRequest = WithId<z.infer<typeof ContactRequestSchema>>;
