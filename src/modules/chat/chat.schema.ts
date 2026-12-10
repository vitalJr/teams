import { z } from 'zod';
import type { WithId } from '../../lib/realtime';

export const MESSAGE_MAX_LENGTH = 1000;

/** Tipos que este app grava (as regras de criação aceitam só estes). */
export const MessageTypeSchema = z.enum(['text']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

/**
 * `/messages/{chatId}/{messageId}`. A leitura é tolerante: mensagens antigas
 * não têm `type` (são texto) e tipos futuros (imagem, sistema) não são
 * descartados; a tela mostra um aviso para os tipos que não conhece.
 */
export const MessageSchema = z.object({
  type: z.string().default('text'),
  senderUid: z.string(),
  text: z.string().default(''),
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
