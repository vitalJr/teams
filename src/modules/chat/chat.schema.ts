import { z } from 'zod';
import { MAX_MENTIONS, MENTION_NAME_MAX_LENGTH } from '../../lib/mentions';
import type { WithId } from '../../lib/realtime';

export const MESSAGE_MAX_LENGTH = 1000;

/** Tipos que este app grava (as regras de criação aceitam só estes). */
export const MessageTypeSchema = z.enum(['text', 'image']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

/** Prefixo obrigatório da miniatura e da imagem completa (BR-ATT-001/002). */
export const IMAGE_DATA_URL_PREFIX = 'data:image/jpeg;base64,';
/** Formato aceito pelas regras: prefixo + base64 com até 2 `=` no fim. */
export const IMAGE_DATA_URL_PATTERN =
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
/** Miniatura (64 px, até 4 KB): data URL inteira com até 6.000 caracteres (BR-ATT-002). */
export const IMAGE_THUMBNAIL_MAX_LENGTH = 6000;
/** Imagem completa (1024 px, até 150 KB): data URL inteira com até 200.000 caracteres (BR-ATT-002). */
export const IMAGE_ATTACHMENT_MAX_LENGTH = 200000;
/** Lado máximo da imagem completa, em px (BR-ATT-002, BR-ATT-006). */
export const IMAGE_MAX_DIMENSION = 1024;

const ImageDimensionSchema = z.number().int().min(1).max(IMAGE_MAX_DIMENSION);

/**
 * `messages/{chatId}/{messageId}/image` (DM-12): miniatura e dimensões da
 * imagem completa depois da compressão (BR-ATT-006). Mesmo formato e limites
 * das regras.
 */
export const MessageImageSchema = z.object({
  thumbnail: z
    .string()
    .max(IMAGE_THUMBNAIL_MAX_LENGTH)
    .regex(IMAGE_DATA_URL_PATTERN),
  width: ImageDimensionSchema,
  height: ImageDimensionSchema,
});
export type MessageImage = z.infer<typeof MessageImageSchema>;

/**
 * `attachments/{chatId}/{messageId}` (DM-12): imagem completa, lida só por id
 * e só ao tocar na miniatura (FR-ATT-002). Valor inválido = falha de download.
 */
export const AttachmentSchema = z
  .string()
  .max(IMAGE_ATTACHMENT_MAX_LENGTH)
  .regex(IMAGE_DATA_URL_PATTERN);

/**
 * `/messages/{chatId}/{messageId}`. A leitura é tolerante: mensagens antigas
 * não têm `type` (são texto) e tipos futuros (sistema) não são descartados; a
 * tela mostra um aviso para os tipos que não conhece. Imagem (`type: 'image'`):
 * `text` é a legenda (`''` sem legenda) e `image` fica `undefined` quando falta
 * ou está fora do formato; nesse caso a tela mostra o mesmo aviso (§9 de
 * attachments), sem descartar a mensagem nem travar a lista.
 * Sistema (`type: 'system'`, só em grupos, BR-GRP-004): `event`, o alvo
 * `targetUid` e, em `groupRenamed`, o novo `name`; o texto é montado no app.
 */
export const MessageSchema = z.object({
  type: z.string().default('text'),
  senderUid: z.string(),
  text: z.string().default(''),
  image: MessageImageSchema.optional().catch(undefined),
  createdAt: z.number(),
  /** Horário do servidor da última edição (W14); o balão mostra "(editada)". */
  editedAt: z.number().optional().catch(undefined),
  /**
   * Horário do servidor de "Apagar para todos" (W15): a tela mostra "Mensagem
   * apagada" e ignora `text`/`image`, se vierem.
   */
  deletedAt: z.number().optional().catch(undefined),
  event: z.string().optional().catch(undefined),
  targetUid: z.string().optional().catch(undefined),
  name: z.string().optional().catch(undefined),
  /**
   * Só texto de grupo (STEP-MEN-01, DM-16): uid → nome como foi escrito.
   * Leitura tolerante: mensagens antigas não têm; valor inválido = sem menções.
   */
  mentions: z.record(z.string(), z.string()).optional().catch(undefined),
});
export type Message = WithId<z.infer<typeof MessageSchema>>;

/**
 * `mentions` a gravar (W12, W14 de grupo): 1 a 19 entradas, uid → nome de 1 a
 * 60 caracteres (BR-MEN-004). As regras conferem membro ativo, autor e texto.
 */
export const MessageMentionsSchema = z
  .record(z.string().min(1).max(128), z.string().min(1).max(MENTION_NAME_MAX_LENGTH))
  .refine(mentions => {
    const count = Object.keys(mentions).length;
    return count >= 1 && count <= MAX_MENTIONS;
  }, 'Menções inválidas.');

/**
 * Mensagem minha criada no aparelho, aguardando a confirmação do servidor
 * (FR-DLV-001). O `id` já é o da gravação (BR-DLV-001) e `createdAt` é a hora
 * local até o servidor devolver a dele (FR-DLV-002). Numa imagem,
 * `attachment` é a imagem completa, gravada junto com a mensagem (W13).
 * `partnerUid`: o outro participante, só no 1:1; num grupo (`chatId` sem
 * `_`) não existe e os destinatários são lidos na hora do envio (W12).
 */
export type OutgoingMessage = Message & {
  chatId: string;
  partnerUid?: string;
  attachment?: string;
};

/** Imagem pronta para enviar: completa, miniatura e dimensões da completa (BR-ATT-002, BR-ATT-006). */
export type PreparedImage = MessageImage & { fullImage: string };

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
  /** Última mensagem que apaguei para mim (W16); prévia sem texto se === `lastMessageId` (BR-MSG-009). */
  hiddenLastMessageId: z.string().optional(),
  /** Horário do servidor ao arquivar (W18); arquivada enquanto existe (D-MSG-1). */
  archivedAt: z.number().optional(),
  /** Horário do servidor ao silenciar (W50); silenciada enquanto existe (BR-MUT-002). Inválido = ausente. */
  mutedAt: z.number().optional().catch(undefined),
  /** Horário do servidor ao fixar (W51); fixada se existe e não arquivada (BR-PIN-002). Inválido = ausente. */
  pinnedAt: z.number().optional().catch(undefined),
  /**
   * Marca "@" (STEP-MEN-02, BR-MEN-007): horário e autor da última mensagem
   * nova que me mencionou; apagada ao abrir o grupo (W17). Inválido = ausente.
   */
  lastMentionAt: z.number().optional().catch(undefined),
  lastMentionBy: z.string().optional().catch(undefined),
  /** Horário do servidor ao apagar a conversa (W19); só mensagens depois dele (BR-MSG-005). */
  clearedAt: z.number().optional(),
});
export type Conversation = WithId<z.infer<typeof ConversationSchema>>;

/** Conversa 1:1 pronta para a lista: com o uid e o nome do outro. */
export type DirectConversation = Conversation & {
  peerUid: string;
  name: string;
};

/** Conversa de grupo pronta para a lista: o `id` é o do grupo e `name` o nome dele. */
export type GroupConversation = Conversation & { name: string };

/** `chatReads/{chatId}/{uid}` (W17, A24): até quando a pessoa leu, horário do servidor. */
export const ChatReadSchema = z.object({ lastReadAt: z.number() });

/** `hiddenMessages/{uid}/{chatId}`: ids das mensagens que apaguei para mim (W16). */
export const HiddenMessagesSchema = z.record(z.string(), z.literal(true));

export const MessageTextSchema = z
  .string()
  .trim()
  .min(1, 'Digite uma mensagem.')
  .max(
    MESSAGE_MAX_LENGTH,
    `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`,
  );

/**
 * Legenda da imagem (BR-ATT-005): espaços nas pontas removidos e até 1000
 * caracteres; `''` (inclusive só espaços) = sem legenda.
 */
export const MessageCaptionSchema = z
  .string()
  .trim()
  .max(
    MESSAGE_MAX_LENGTH,
    `A legenda pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.`,
  );
