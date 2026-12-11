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

/**
 * Mensagem minha criada no aparelho, aguardando a confirmação do servidor
 * (FR-DLV-001). O `id` já é o da gravação (BR-DLV-001) e `createdAt` é a hora
 * local até o servidor devolver a dele (FR-DLV-002).
 */
export type OutgoingMessage = Message & { chatId: string; partnerUid: string };

/**
 * `/conversations/{uid}/{chatId}` — resumo exibido na aba "Conversas"; o id do
 * item é o `chatId`. Resumos no formato antigo (sem `lastMessageId`) são
 * descartados. `name`/`email` são do outro participante (só em conversas 1:1).
 */
export const ConversationSchema = z.object({
  lastMessageId: z.string(),
  lastMessage: z.string(),
  lastMessageType: z.string(),
  lastSenderUid: z.string(),
  updatedAt: z.number(),
  unreadCount: z.number().int().nonnegative(),
  name: z.string().optional(),
  email: z.string().optional(),
});
export type Conversation = WithId<z.infer<typeof ConversationSchema>>;

/** Conversa 1:1 pronta para a lista: com o uid e o nome do outro. */
export type DirectConversation = Conversation & {
  peerUid: string;
  name: string;
};

export const MessageTextSchema = z
  .string()
  .trim()
  .min(1, 'Digite uma mensagem.')
  .max(
    MESSAGE_MAX_LENGTH,
    `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`,
  );
