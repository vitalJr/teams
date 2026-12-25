import { z } from 'zod';
import type { WithId } from '../../lib/realtime';

/** `chats/{groupId}` (DM-9): nome atual, criação e criador. Sem foto (BR-GRP-009). */
export const GroupSchema = z.object({
  name: z.string(),
  createdAt: z.number(),
  createdBy: z.string(),
});
export type Group = z.infer<typeof GroupSchema>;

/**
 * `chatMembers/{groupId}/{uid}` (DM-9): papel, entrada, saída e a cópia do
 * nome (BR-PRF-006). Um papel desconhecido conta como membro comum; um nome
 * fora do formato fica sem cópia (o app usa a reserva, Q-GRP-3 = A).
 */
export const ChatMemberSchema = z.object({
  role: z.enum(['admin', 'member']).catch('member'),
  joinedAt: z.number(),
  leftAt: z.number().optional().catch(undefined),
  name: z.string().min(1).optional().catch(undefined),
});
export type ChatMember = WithId<z.infer<typeof ChatMemberSchema>>;
