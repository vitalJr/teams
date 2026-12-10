import { z } from 'zod';
import type { WithId } from '../../lib/realtime';

export const MESSAGE_MAX_LENGTH = 1000;

/** `/messages/{chatId}/{messageId}` */
export const MessageSchema = z.object({
  senderUid: z.string(),
  text: z.string(),
  createdAt: z.number(),
});
export type Message = WithId<z.infer<typeof MessageSchema>>;

/** `/conversations/{uid}/{otherUid}` — resumo exibido na aba "Conversas". */
export const ConversationSchema = z.object({
  name: z.string(),
  email: z.string(),
  lastMessage: z.string(),
  updatedAt: z.number(),
});
export type Conversation = WithId<z.infer<typeof ConversationSchema>>;

export const MessageTextSchema = z
  .string()
  .trim()
  .min(1, 'Digite uma mensagem.')
  .max(
    MESSAGE_MAX_LENGTH,
    `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`,
  );
