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

/**
 * `/sentRequests/{fromUid}/{toUid}` — o id do item é o uid do destinatário.
 * `name` é opcional: o remetente só lê o perfil do destinatário depois do envio.
 */
export const SentRequestSchema = z.object({
  name: z.string().optional(),
  email: z.string(),
  createdAt: z.number(),
});
export type SentRequest = WithId<z.infer<typeof SentRequestSchema>>;
