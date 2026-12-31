import {
  endAt,
  get,
  increment,
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  startAt,
  update,
  type QueryConstraint,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { isArchived } from '../../lib/archive';
import { isMuted } from '../../lib/mute';
import type { PinState } from '../../lib/pin';
import { buildClearConversationUpdate } from '../../lib/clear-conversation';
import { combineSubscriptions } from '../../lib/combine-subscriptions';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { UNKNOWN_CONTACT_NAME } from '../../lib/format';
import { chatIdFor, isGroupChatId, peerUid } from '../../lib/keys';
import { ACCOUNT_DELETED_SEND_REJECTED } from '../../lib/deleted-users';
import { DELETED_PREVIEW_TYPE } from '../../lib/message-delete';
import { buildMarkAsReadUpdate } from '../../lib/read-receipts';
import { DIRECT_SEND_REJECTED } from '../../lib/message-edit';
import { toOlderPage } from '../../lib/message-history';
import { MENTION_TRIGGER, type MessageMentions } from '../../lib/mentions';
import {
  createLoadedMessages,
  type LoadedMessage,
} from '../../lib/loaded-messages';
import { createOutbox } from '../../lib/outbox';
import {
  createSessionImages,
  sessionImageKey,
  type SessionImage,
} from '../../lib/session-images';
import { parseList, subscribeList, type Unsubscribe } from '../../lib/realtime';
import {
  createReturnedTexts,
  resolveReturnedText,
  type ReturnedMessage,
} from '../../lib/returned-texts';
import { createSendRejections } from '../../lib/send-rejections';
import { TimeoutError, withTimeout } from '../../lib/timeout';
import { parseInput } from '../../lib/validation';
import type { UserProfile } from '../auth/auth.schema';
import {
  getCurrentUid,
  getMyProfile,
  retryIfMyNameWasStale,
  requireUser,
  subscribeAuthState,
} from '../auth/auth.service';
import { subscribeConnection } from '../connection/connection.service';
import { recheckDeletedUser } from '../users/deleted-users.service';
import { ContactSchema, type Contact } from '../contacts/contacts.schema';
import { subscribeContacts } from '../contacts/contacts.service';
import {
  readActiveRecipients,
  writeGroupMessage,
} from '../groups/group.service';
import { typingPath } from '../presence/typing.service';
import {
  AttachmentSchema,
  ChatReadSchema,
  ConversationSchema,
  MessageCaptionSchema,
  MessageImageSchema,
  MessageMentionsSchema,
  MessageSchema,
  MessageTextSchema,
  type Conversation,
  type DirectConversation,
  type GroupConversation,
  type Message,
  type MessageType,
  type OutgoingMessage,
  type PreparedImage,
} from './chat.schema';

/**
 * Mensagens por página, na abertura e em cada "carregar anteriores"
 * (BR-HIS-001). As regras aceitam `limitToLast` até 100.
 */
export const MESSAGES_PAGE_SIZE = 50;

/** Sem conexão o `get()` não falha sozinho: desiste depois deste tempo. */
export const OLDER_MESSAGES_TIMEOUT_MS = 10000;

/** Sem confirmação neste tempo, a mensagem passa a "falhou" (BR-DLV-002). */
export const SEND_TIMEOUT_MS = 15000;

/** Sem resposta neste tempo, o download da imagem completa falha (pergunta 28). */
export const ATTACHMENT_TIMEOUT_MS = 15000;

/** Tempo máximo da conferência por id antes de gravar de novo (BR-DLV-003). */
export const MESSAGE_CHECK_TIMEOUT_MS = 10000;

const TEXT_MESSAGE_TYPE: MessageType = 'text';
const IMAGE_MESSAGE_TYPE: MessageType = 'image';

type SendInput = {
  chatId: string;
  messageId: string;
  myUid: string;
  myProfile: { name: string; email: string };
  partnerUid: string;
};

type SendTextInput = SendInput & { text: string };

type SendImageInput = SendInput & {
  /** Legenda já sem espaços nas pontas; `''` = sem legenda (BR-ATT-005). */
  caption: string;
  image: PreparedImage;
};

/**
 * Os resumos dos dois lados e o fim do meu "digitando" (parte comum de W11 e W13). Os campos vão como
 * caminhos separados para não apagar os demais campos do dono. No meu resumo
 * não vão `name`/`email` do outro: as regras os comparam com `users/{outro}`,
 * que não posso ler; a lista usa o que o outro grava no meu resumo ou, sem
 * isso, a cópia em `contacts`.
 */
function buildSummariesUpdate(
  { chatId, messageId, myUid, myProfile, partnerUid }: SendInput,
  lastMessage: string,
  lastMessageType: MessageType,
): Record<string, unknown> {
  const mine = `conversations/${myUid}/${chatId}`;
  const theirs = `conversations/${partnerUid}/${chatId}`;
  const preview = (summary: string) => ({
    [`${summary}/lastMessageId`]: messageId,
    [`${summary}/lastMessage`]: lastMessage,
    [`${summary}/lastMessageType`]: lastMessageType,
    [`${summary}/lastSenderUid`]: myUid,
    [`${summary}/updatedAt`]: serverTimestamp(),
  });
  return {
    ...preview(mine),
    // Quem envia leu a conversa; também completa o resumo na 1ª mensagem.
    [`${mine}/unreadCount`]: 0,
    ...preview(theirs),
    [`${theirs}/unreadCount`]: increment(1),
    [`${theirs}/name`]: myProfile.name,
    [`${theirs}/email`]: myProfile.email,
    // Enviar apaga o meu "digitando" na mesma operação (W27).
    [typingPath(chatId, myUid)]: null,
  };
}

/**
 * W11 (data-model/write-sets.md): a mensagem e os resumos dos dois lados, num
 * único `update`.
 */
export function buildSendTextUpdate(
  input: SendTextInput,
): Record<string, unknown> {
  return {
    [`messages/${input.chatId}/${input.messageId}`]: {
      type: TEXT_MESSAGE_TYPE,
      senderUid: input.myUid,
      text: input.text,
      createdAt: serverTimestamp(),
    },
    ...buildSummariesUpdate(input, input.text, TEXT_MESSAGE_TYPE),
  };
}

/**
 * W13 (data-model/write-sets.md): a mensagem de imagem, a imagem completa e
 * os resumos dos dois lados, num único `update` (BR-ATT-003). `text` só vai
 * com legenda (nunca `text: ''`); no resumo, `lastMessage` é a legenda ou
 * `''` (o rótulo "Foto" é do app).
 */
export function buildSendImageUpdate(
  input: SendImageInput,
): Record<string, unknown> {
  const { thumbnail, width, height, fullImage } = input.image;
  return {
    [`messages/${input.chatId}/${input.messageId}`]: {
      type: IMAGE_MESSAGE_TYPE,
      senderUid: input.myUid,
      ...(input.caption === '' ? {} : { text: input.caption }),
      image: { thumbnail, width, height },
      createdAt: serverTimestamp(),
    },
    [`attachments/${input.chatId}/${input.messageId}`]: fullImage,
    ...buildSummariesUpdate(input, input.caption, IMAGE_MESSAGE_TYPE),
  };
}

/** Gera no aparelho o id definitivo da mensagem, com `push().key` (BR-DLV-001). */
function newMessageId(chatId: string): string {
  const messageId = push(ref(db, `messages/${chatId}`)).key;
  if (messageId === null) {
    throw new AppError('unexpected', 'Não foi possível enviar a mensagem.');
  }
  return messageId;
}

/**
 * Cria a mensagem no aparelho, sem rede: valida o texto e gera o id com
 * `push().key`, que é o id definitivo da gravação (BR-DLV-001).
 */
export function createTextMessage(
  partnerUid: string,
  textInput: unknown,
): OutgoingMessage {
  const user = requireUser();
  return createTextMessageIn(chatIdFor(user.uid, partnerUid), textInput, {
    partnerUid,
  });
}

/**
 * Mensagem de texto de um grupo (W12): sem `partnerUid`. `mentions`: o mapa
 * das menções escolhidas na lista (STEP-MEN-01); só vão as que estão no texto.
 */
export function createGroupTextMessage(
  groupId: string,
  textInput: unknown,
  mentions: MessageMentions | null = null,
): OutgoingMessage {
  return createTextMessageIn(groupId, textInput, {}, mentions);
}

function createTextMessageIn(
  chatId: string,
  textInput: unknown,
  target: { partnerUid?: string },
  mentionsInput: MessageMentions | null = null,
): OutgoingMessage {
  const text = parseInput(MessageTextSchema, textInput);
  const mentions = mentionsInText(text, mentionsInput);
  const user = requireUser();
  return {
    id: newMessageId(chatId),
    chatId,
    ...target,
    type: TEXT_MESSAGE_TYPE,
    senderUid: user.uid,
    text,
    ...(mentions === undefined ? {} : { mentions }),
    createdAt: Date.now(),
  };
}

/** As menções cujo "@{nome}" está no texto final (a regra exige), validadas. */
function mentionsInText(
  text: string,
  mentions: MessageMentions | null,
): MessageMentions | undefined {
  if (mentions === null) {
    return undefined;
  }
  const kept = Object.entries(mentions).filter(([, name]) =>
    text.includes(MENTION_TRIGGER + name),
  );
  return kept.length === 0
    ? undefined
    : parseInput(MessageMentionsSchema, Object.fromEntries(kept));
}

/**
 * Mensagem de imagem criada no aparelho, sem rede (FR-ATT-001): legenda sem
 * espaços nas pontas (só espaços = sem legenda, BR-ATT-005), miniatura,
 * dimensões e imagem completa conferidas com os limites das regras.
 */
export function createImageMessage(
  partnerUid: string,
  image: PreparedImage,
  captionInput: unknown,
): OutgoingMessage {
  const user = requireUser();
  return createImageMessageIn(
    chatIdFor(user.uid, partnerUid),
    image,
    captionInput,
    { partnerUid },
  );
}

/** Mensagem de imagem de um grupo (W13 em grupo): sem `partnerUid`. */
export function createGroupImageMessage(
  groupId: string,
  image: PreparedImage,
  captionInput: unknown,
): OutgoingMessage {
  return createImageMessageIn(groupId, image, captionInput, {});
}

function createImageMessageIn(
  chatId: string,
  image: PreparedImage,
  captionInput: unknown,
  target: { partnerUid?: string },
): OutgoingMessage {
  const caption = parseInput(MessageCaptionSchema, captionInput);
  const { thumbnail, width, height } = parseInput(MessageImageSchema, image);
  const fullImage = parseInput(AttachmentSchema, image.fullImage);
  const user = requireUser();
  return {
    id: newMessageId(chatId),
    chatId,
    ...target,
    type: IMAGE_MESSAGE_TYPE,
    senderUid: user.uid,
    text: caption,
    image: { thumbnail, width, height },
    attachment: fullImage,
    createdAt: Date.now(),
  };
}

/** O `update` da mensagem: W13 para imagem, W11 para texto. */
function buildSendUpdate(
  message: OutgoingMessage,
  myProfile: { name: string; email: string },
): Record<string, unknown> {
  if (message.partnerUid === undefined) {
    throw new AppError('unexpected', 'Não foi possível enviar a mensagem.');
  }
  const input: SendInput = {
    chatId: message.chatId,
    messageId: message.id,
    myUid: message.senderUid,
    myProfile,
    partnerUid: message.partnerUid,
  };
  if (
    message.type === IMAGE_MESSAGE_TYPE &&
    message.image !== undefined &&
    message.attachment !== undefined
  ) {
    return buildSendImageUpdate({
      ...input,
      caption: message.text,
      image: { ...message.image, fullImage: message.attachment },
    });
  }
  return buildSendTextUpdate({ ...input, text: message.text });
}

/**
 * Grava a mensagem e o resumo dos dois lados (W11 ou W13). O `update` começa
 * na hora (sem `await` antes), para que as gravações sigam a ordem da fila,
 * com textos e imagens juntos (BR-ATT-007); sem conexão, o SDK guarda a
 * gravação e a envia quando a conexão volta. Resolve com a confirmação do
 * servidor.
 */
export async function writeMessage(
  message: OutgoingMessage,
  myProfile: { name: string; email: string },
): Promise<void> {
  const writeWith = (profile: { name: string; email: string }) =>
    update(ref(db), buildSendUpdate(message, profile));
  const write = writeWith(myProfile);
  try {
    await write;
  } catch (error) {
    try {
      // Negado só porque o meu nome mudou em outro aparelho: tenta de novo.
      await retryIfMyNameWasStale(error, myProfile, writeWith);
    } catch (finalError) {
      // As regras negam o envio quando o contato não existe mais dos dois
      // lados (removido durante a conversa, FR-CON-001/002) ou quando a conta
      // do outro foi excluída: o marcador escolhe o motivo (S-DEL-9).
      if (isPermissionDenied(finalError)) {
        throw new AppError(
          'message-not-allowed',
          await directSendRejectedReason(message.partnerUid),
        );
      }
      // Inesperado: registra; a bolha mostra a falha com "Tentar de novo".
      console.error(finalError);
      throw finalError;
    }
  }
}

/** Motivo do envio 1:1 recusado: conta excluída, senão o neutro (não revela bloqueio). */
async function directSendRejectedReason(
  partnerUid: string | undefined,
): Promise<string> {
  const isDeleted =
    partnerUid !== undefined && (await recheckDeletedUser(partnerUid));
  return isDeleted ? ACCOUNT_DELETED_SEND_REJECTED : DIRECT_SEND_REJECTED;
}

/** Recusa das regras: repetir não adianta, então não há "Tentar de novo" (FR-DLV-003). */
export const isSendNotAllowed = (error: unknown): boolean =>
  error instanceof AppError && error.code === 'message-not-allowed';

/** Se a conversa 1:1 aceita mensagens: `unknown` enquanto os contatos carregam. */
export type ChatAccess = 'unknown' | 'open' | 'readOnly';

/**
 * Somente leitura (FR-CON-001, BR-DLV-006): o outro não está nos meus contatos
 * (`null`), ou um envio meu foi recusado pelas regras enquanto eu tinha este
 * mesmo contato (o lado dele não existe mais; o app só lê o próprio lado).
 * `rejectedContactCreatedAt` é o `createdAt` do contato na hora da recusa
 * (`null` sem contato; `undefined` sem recusa): um contato refeito por um novo
 * pedido tem outro `createdAt` e reabre a conversa. Não compara relógios.
 */
export function chatAccess(
  contact: Pick<Contact, 'createdAt'> | null | undefined,
  rejectedContactCreatedAt: number | null | undefined,
): ChatAccess {
  if (contact === undefined) {
    return 'unknown';
  }
  if (contact === null) {
    return 'readOnly';
  }
  return rejectedContactCreatedAt === contact.createdAt ? 'readOnly' : 'open';
}

/** O valor lido em `messages/{chatId}/{id}` é a minha mensagem (BR-DLV-003)? */
export function isMessageBy(value: unknown, senderUid: string): boolean {
  const parsed = MessageSchema.safeParse(value);
  return parsed.success && parsed.data.senderUid === senderUid;
}

/**
 * Confere no servidor, pelo id, se a mensagem já foi gravada por mim. Só é
 * chamada sem gravação dela pendente no SDK: senão o `get()` devolveria a
 * cópia local (S-DLV-7).
 */
export async function isMessageOnServer(
  message: Pick<OutgoingMessage, 'id' | 'chatId' | 'senderUid'>,
): Promise<boolean> {
  const snapshot = await withTimeout(
    get(ref(db, `messages/${message.chatId}/${message.id}`)),
    MESSAGE_CHECK_TIMEOUT_MS,
  );
  return isMessageBy(snapshot.val(), message.senderUid);
}

/**
 * Grava uma mensagem de grupo (W12 ou W13 em grupo) para os `recipients` lidos
 * antes do envio; `null` = já não sou membro ativo (recusa definitiva).
 */
function writeGroupOutgoing(
  message: OutgoingMessage,
  recipients: string[] | null,
): Promise<void> {
  const image =
    message.type === IMAGE_MESSAGE_TYPE &&
    message.image !== undefined &&
    message.attachment !== undefined
      ? { ...message.image, fullImage: message.attachment }
      : undefined;
  return writeGroupMessage(
    {
      groupId: message.chatId,
      messageId: message.id,
      myUid: message.senderUid,
      text: message.text,
      image,
      mentions: message.mentions,
    },
    recipients,
  ).catch(error => {
    if (!isSendNotAllowed(error)) {
      console.error(error);
    }
    throw error;
  });
}

/** O que o envio precisa ler antes: meu perfil (1:1) ou os membros ativos (grupo). */
type SendContext =
  | { kind: 'direct'; profile: UserProfile }
  | { kind: 'group'; recipients: string[] | null };

async function prepareSend(message: OutgoingMessage): Promise<SendContext> {
  if (message.partnerUid === undefined) {
    return {
      kind: 'group',
      recipients: await readActiveRecipients(message.senderUid, message.chatId),
    };
  }
  return { kind: 'direct', profile: await getMyProfile() };
}

/** Conversas em que um envio meu foi recusado pelas regras (somente leitura). */
const sendRejections = createSendRejections();

/**
 * Guarda a recusa com o contato que eu tinha naquela hora, lido do meu lado.
 * Sem a leitura (ex.: caiu a conexão), não guarda: o balão já mostra o motivo.
 */
async function recordSendRejection(message: OutgoingMessage): Promise<void> {
  // Grupo: o somente leitura vem da minha entrada em `chatMembers`, não daqui.
  if (message.partnerUid === undefined) {
    return;
  }
  try {
    const snapshot = await withTimeout(
      get(ref(db, `contacts/${message.senderUid}/${message.partnerUid}`)),
      MESSAGE_CHECK_TIMEOUT_MS,
    );
    const contact = ContactSchema.safeParse(snapshot.val());
    sendRejections.record(
      message.senderUid,
      message.chatId,
      contact.success ? contact.data.createdAt : null,
    );
  } catch (error) {
    if (!(error instanceof TimeoutError)) {
      console.error(error);
    }
  }
}

export const subscribeSendRejections = sendRejections.subscribe;
export const getSendRejectionsSnapshot = sendRejections.getSnapshot;

/** Mensagens minhas aguardando confirmação, de todas as conversas (BR-DLV-004). */
const outbox = createOutbox<OutgoingMessage, SendContext>({
  prepare: prepareSend,
  write: (message, context) =>
    context.kind === 'group'
      ? writeGroupOutgoing(message, context.recipients)
      : writeMessage(message, context.profile),
  isOnServer: isMessageOnServer,
  isFinalRejection: isSendNotAllowed,
  onFinalRejection: message => {
    recordSendRejection(message).catch(error => console.error(error));
  },
  failAfterMs: SEND_TIMEOUT_MS,
});

/**
 * Envio otimista (FR-DLV-001): a mensagem entra na fila e aparece na hora como
 * "enviando"; a gravação segue mesmo se o usuário sair da conversa. Lança erro
 * só quando o texto é inválido ou não há sessão.
 */
export function sendMessage(partnerUid: string, textInput: unknown): void {
  const message = createTextMessage(partnerUid, textInput);
  clearWhenSessionChanges(message.senderUid);
  watchConnection();
  outbox.enqueue(message);
}

/**
 * Envio otimista de uma imagem (FR-ATT-001, FR-ATT-004): entra na mesma fila
 * dos textos e aparece na hora já carregada, com a imagem local (BR-ATT-010).
 * Lança erro só quando a legenda ou a imagem são inválidas ou não há sessão.
 */
export function sendImage(
  partnerUid: string,
  image: PreparedImage,
  captionInput: unknown,
): void {
  const message = createImageMessage(partnerUid, image, captionInput);
  clearWhenSessionChanges(message.senderUid);
  watchConnection();
  sessionImages.put(
    sessionImageKey(message.chatId, message.id),
    image.fullImage,
  );
  outbox.enqueue(message);
}

/** Envio otimista de texto num grupo (W12, FR-GRP-004): mesma fila do 1:1. */
export function sendGroupMessage(
  groupId: string,
  textInput: unknown,
  mentions: MessageMentions | null = null,
): void {
  enqueueOutgoing(createGroupTextMessage(groupId, textInput, mentions));
}

/** Envio otimista de imagem num grupo (W13 em grupo): mesma fila do 1:1. */
export function sendGroupImage(
  groupId: string,
  image: PreparedImage,
  captionInput: unknown,
): void {
  const message = createGroupImageMessage(groupId, image, captionInput);
  sessionImages.put(
    sessionImageKey(message.chatId, message.id),
    image.fullImage,
  );
  enqueueOutgoing(message);
}

function enqueueOutgoing(message: OutgoingMessage) {
  clearWhenSessionChanges(message.senderUid);
  watchConnection();
  outbox.enqueue(message);
}

/** "Tentar de novo" numa mensagem com falha: mesmo id (BR-DLV-001). */
export const retryMessage = (messageId: string): void =>
  outbox.retry(messageId);

/** "Apagar" numa mensagem com falha: some do aparelho, nada é gravado. */
export const discardMessage = (messageId: string): void =>
  outbox.remove(messageId);

let isWatchingConnection = false;
let isConnectedNow = false;

/** A fila só entrega ao SDK com conexão (Q-DLV-9); escuta enquanto o app está aberto. */
function watchConnection() {
  if (isWatchingConnection) {
    return;
  }
  isWatchingConnection = true;
  subscribeConnection(isConnected => {
    isConnectedNow = isConnected;
    outbox.setConnected(isConnected);
  });
}

/** Texto da última pendente de cada conversa de quem saiu da conta (FR-DLV-005). */
/** Pendente guardada ao sair da conta, com as menções do texto (STEP-MEN-01). */
type ReturnedChatMessage = ReturnedMessage & { mentions?: MessageMentions };

const returnedTexts = createReturnedTexts<ReturnedChatMessage>();

/**
 * Só o texto (ou a legenda), as menções e o id: a imagem pendente nunca é
 * guardada para depois (BR-ATT-008).
 */
const toReturnedMessage = ({
  id,
  chatId,
  senderUid,
  text,
  mentions,
}: OutgoingMessage): ReturnedChatMessage => ({
  id,
  chatId,
  senderUid,
  text,
  ...(mentions === undefined ? {} : { mentions }),
});

/** Mensagens que o chat mostrou nesta sessão, para a busca de Conversas (FR-SRC-004). */
const loadedMessages = createLoadedMessages();

/** Imagens completas baixadas nesta sessão (BR-ATT-010). */
const sessionImages = createSessionImages();

let sessionUid: string | null = null;
let isWatchingSession = false;

/**
 * O que fica na memória é de quem estava logado. Ao sair (ou trocar de conta):
 * - a fila de pendentes ("enviando" e "falhou") é esvaziada, sem erro nem
 *   aviso, e nada mais é enviado (BR-DLV-005). O que o SDK já tinha recebido é
 *   recusado pelas regras (`senderUid` ≠ `auth.uid`). Antes, o texto da última
 *   pendente de cada conversa vira texto devolvido (BR-DLV-005, BR-DLV-007);
 * - as mensagens guardadas para a busca são apagadas (BR-SRC-007);
 * - as imagens baixadas são esquecidas (BR-ATT-010).
 */
function clearWhenSessionChanges(uid: string) {
  sessionUid = uid;
  if (isWatchingSession) {
    return;
  }
  isWatchingSession = true;
  subscribeAuthState(user => {
    const currentUid = user?.uid ?? null;
    if (currentUid !== sessionUid) {
      sessionUid = currentUid;
      returnedTexts.keep(
        outbox.getState().entries.map(entry => toReturnedMessage(entry.item)),
      );
      outbox.clear();
      loadedMessages.clear();
      sendRejections.clear();
      sessionImages.clear();
    }
  });
}

/**
 * Exclusão da conta (S-DEL-6, BR-DLV-005): apaga do aparelho tudo o que foi
 * guardado do usuário, sem devolver texto: envios pendentes e com falha,
 * textos devolvidos, mensagens guardadas para a busca e imagens da sessão.
 */
export function discardSessionData(): void {
  outbox.clear();
  returnedTexts.clear();
  loadedMessages.clear();
  sendRejections.clear();
  sessionImages.clear();
}

/**
 * Guarda para a busca o que o chat com `partnerUid` mostra agora (BR-SRC-006,
 * BR-SRC-010). Ignorado se a sessão já não é de `uid` (chat ainda fechando
 * depois de sair da conta).
 */
export function rememberShownMessages(
  uid: string,
  partnerUid: string,
  shown: readonly LoadedMessage[],
  hiddenIds?: ReadonlySet<string>,
): void {
  if (getCurrentUid() !== uid) {
    return;
  }
  rememberShownChatMessages(uid, chatIdFor(uid, partnerUid), shown, hiddenIds);
}

/** O mesmo de `rememberShownMessages`, pelo id da conversa (também grupos). */
export function rememberShownChatMessages(
  uid: string,
  chatId: string,
  shown: readonly LoadedMessage[],
  hiddenIds?: ReadonlySet<string>,
): void {
  if (getCurrentUid() !== uid) {
    return;
  }
  clearWhenSessionChanges(uid);
  loadedMessages.remember(uid, chatId, shown, hiddenIds);
}

/**
 * W19 — apagar a conversa com `partnerUid` só para mim (FR-MSG-006) e
 * esquecer as mensagens guardadas para a busca (BR-SRC-007). Quem chama já
 * conferiu a conexão (S-MSG-3).
 */
export function clearConversation(
  uid: string,
  partnerUid: string,
): Promise<void> {
  return clearChat(uid, chatIdFor(uid, partnerUid));
}

/** W19 pelo id da conversa (1:1 ou grupo, BR-MSG-005); `wasArchived`: tira também `pinnedAt`. */
export function clearChat(
  uid: string,
  chatId: string,
  wasArchived = false,
): Promise<void> {
  const clearing = update(
    ref(db),
    buildClearConversationUpdate(uid, chatId, serverTimestamp(), wasArchived),
  );
  loadedMessages.forget(uid, chatId);
  return clearing;
}

export const subscribeLoadedMessages = loadedMessages.subscribe;
export const getLoadedMessagesSnapshot = loadedMessages.getSnapshot;

/**
 * Imagem completa de `attachments/{chatId}/{messageId}` (A19): uma leitura só
 * por id, nunca uma assinatura. Ausente, fora do formato, negada ou sem
 * resposta em 15 s → erro.
 */
export async function readAttachment(
  chatId: string,
  messageId: string,
): Promise<string> {
  const snapshot = await withTimeout(
    get(ref(db, `attachments/${chatId}/${messageId}`)),
    ATTACHMENT_TIMEOUT_MS,
  );
  const parsed = AttachmentSchema.safeParse(snapshot.val());
  if (!parsed.success) {
    throw new AppError(
      'image-unavailable',
      'Não foi possível carregar a imagem.',
    );
  }
  return parsed.data;
}

/** Falhas esperadas do download: sem resposta, negada ou anexo inválido. */
const isExpectedAttachmentError = (error: unknown) =>
  error instanceof TimeoutError ||
  error instanceof AppError ||
  isPermissionDenied(error);

async function readAttachmentReportingUnexpected(
  chatId: string,
  messageId: string,
): Promise<string> {
  try {
    return await readAttachment(chatId, messageId);
  } catch (error) {
    if (!isExpectedAttachmentError(error)) {
      console.error(error);
    }
    throw error;
  }
}

/**
 * Baixa a imagem completa para a memória da sessão (FR-ATT-002, BR-ATT-010).
 * Sem conexão falha na hora, sem pedido. Já baixada ou baixando: não lê de
 * novo. Resolve `true` quando a imagem está disponível; nunca rejeita.
 */
export function downloadImage(
  chatId: string,
  messageId: string,
  isConnected: boolean,
): Promise<boolean> {
  clearWhenSessionChanges(requireUser().uid);
  const key = sessionImageKey(chatId, messageId);
  if (sessionImages.get(key)?.status === 'loaded') {
    return Promise.resolve(true);
  }
  if (!isConnected) {
    sessionImages.fail(key);
    return Promise.resolve(false);
  }
  return sessionImages.load(key, () =>
    readAttachmentReportingUnexpected(chatId, messageId),
  );
}

/** Imagem da sessão que não pôde ser exibida: sai da memória e volta a "erro". */
export function forgetBrokenImage(chatId: string, messageId: string): void {
  sessionImages.fail(sessionImageKey(chatId, messageId));
}

export const getSessionImage = (
  chatId: string,
  messageId: string,
): SessionImage | undefined =>
  sessionImages.get(sessionImageKey(chatId, messageId));

/** Imagem apagada para todos (W15): sai da memória da sessão (BR-ATT-010). */
export function forgetDeletedImage(chatId: string, messageId: string): void {
  sessionImages.forgetDeleted(sessionImageKey(chatId, messageId));
}

/** A imagem foi apagada para todos nesta sessão (o visualizador fecha, S-MSG-4). */
export const isSessionImageDeleted = (
  chatId: string,
  messageId: string,
): boolean => sessionImages.isDeleted(sessionImageKey(chatId, messageId));

export const subscribeSessionImages = sessionImages.subscribe;

export const subscribeOutbox = outbox.subscribe;
export const getOutboxState = outbox.getState;

/**
 * Texto devolvido da conversa com `partnerUid` para o campo, ou `null`. É
 * tirado da memória na hora (uso único, BR-DLV-006): numa conversa somente
 * leitura, ou se a mensagem já chegou ao servidor, ele some sem aviso.
 */
export function takeReturnedText(
  partnerUid: string,
  isReadOnly: boolean,
): Promise<string | null> {
  const { uid } = requireUser();
  return takeReturnedChatText(chatIdFor(uid, partnerUid), isReadOnly);
}

/** O mesmo de `takeReturnedText`, pelo id da conversa (também grupos). */
export async function takeReturnedChatText(
  chatId: string,
  isReadOnly: boolean,
): Promise<string | null> {
  return (await takeReturnedChatMessage(chatId, isReadOnly))?.text ?? null;
}

/** O texto devolvido e as menções dele (grupo), ou `null` (FR-DLV-005). */
export async function takeReturnedChatMessage(
  chatId: string,
  isReadOnly: boolean,
): Promise<{ text: string; mentions?: MessageMentions } | null> {
  const { uid } = requireUser();
  const message = returnedTexts.take(uid, chatId);
  const text = await resolveReturnedText(message, {
    isReadOnly,
    isConnected: isConnectedNow,
    isOnServer: isMessageOnServer,
  });
  if (text === null) {
    return null;
  }
  return message?.mentions === undefined
    ? { text }
    : { text, mentions: message.mentions };
}

/**
 * Depois de apagar a conversa, as consultas começam logo após `clearedAt`
 * (`createdAt` é inteiro em ms, então `+ 1` = "> clearedAt", W19). Sem
 * `clearedAt`, as consultas ficam como antes.
 */
const afterClearedAtConstraints = (
  clearedAt: number | undefined,
): QueryConstraint[] =>
  clearedAt === undefined ? [] : [startAt(clearedAt + 1)];

/**
 * Página mais recente da conversa, em tempo real e em ordem cronológica (A12),
 * só com as mensagens depois de `clearedAt` (BR-MSG-005). As regras só liberam
 * a leitura por esta consulta (ordenada por `createdAt` e limitada).
 */
export function subscribeMessages(
  uid: string,
  partnerUid: string,
  clearedAt: number | undefined,
  onData: (messages: Message[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const messagesQuery = query(
    ref(db, `messages/${chatIdFor(uid, partnerUid)}`),
    orderByChild('createdAt'),
    ...afterClearedAtConstraints(clearedAt),
    limitToLast(MESSAGES_PAGE_SIZE),
  );
  return subscribeList(messagesQuery, MessageSchema, onData, onError);
}

/**
 * Uma mensagem por id, em tempo real (A14): as carregadas fora da página em
 * tempo real que ainda podem ser editadas ou apagadas. Valor ausente ou fora
 * do formato é ignorado.
 */
export function subscribeChatMessage(
  chatId: string,
  messageId: string,
  onData: (message: Message) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `messages/${chatId}/${messageId}`),
    snapshot => {
      const parsed = MessageSchema.safeParse(snapshot.val());
      if (parsed.success) {
        onData({ ...parsed.data, id: messageId });
      }
    },
    onError,
  );
}

/**
 * Escuta o `clearedAt` do meu resumo da conversa com `partnerUid` (`undefined`
 * sem resumo ou se nunca apaguei). Sai do cache do listener de Conversas.
 */
export function subscribeClearedAt(
  uid: string,
  partnerUid: string,
  onData: (clearedAt: number | undefined) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeChatClearedAt(
    uid,
    chatIdFor(uid, partnerUid),
    onData,
    onError,
  );
}

/** O mesmo de `subscribeClearedAt`, pelo id da conversa (também grupos). */
export function subscribeChatClearedAt(
  uid: string,
  chatId: string,
  onData: (clearedAt: number | undefined) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `conversations/${uid}/${chatId}/clearedAt`),
    snapshot => {
      const clearedAt = ConversationSchema.shape.clearedAt.safeParse(
        snapshot.val(),
      );
      onData(clearedAt.success ? clearedAt.data : undefined);
    },
    onError,
  );
}

/**
 * A página anterior à mensagem `cursor` (A13): mesma consulta da abertura,
 * terminando no cursor por `createdAt` e chave, para não pular nem repetir
 * mensagens com o mesmo `createdAt`, e começando depois de `clearedAt`
 * (BR-MSG-005). Leitura única: não fica em tempo real (BR-HIS-002).
 */
export async function loadOlderMessages(
  uid: string,
  partnerUid: string,
  cursor: Pick<Message, 'id' | 'createdAt'>,
  clearedAt?: number,
): Promise<{ messages: Message[]; hasMore: boolean }> {
  const olderQuery = query(
    ref(db, `messages/${chatIdFor(uid, partnerUid)}`),
    orderByChild('createdAt'),
    ...afterClearedAtConstraints(clearedAt),
    endAt(cursor.createdAt, cursor.id),
    limitToLast(MESSAGES_PAGE_SIZE + 1),
  );
  const snapshot = await withTimeout(
    get(olderQuery),
    OLDER_MESSAGES_TIMEOUT_MS,
  );
  return toOlderPage(
    parseList(snapshot, MessageSchema),
    cursor.id,
    snapshot.size,
    MESSAGES_PAGE_SIZE,
  );
}

/** Nome e e-mail do outro guardados no meu resumo da conversa 1:1. */
/** Do meu resumo: a cópia do outro e a última mensagem (para a marca do W16). */
export type ChatPartnerCopy = {
  name?: string;
  email?: string;
  lastMessageId?: string;
  /** Arquivada: "Apagar conversa" também tira `pinnedAt` (W19, BR-PIN-006). */
  archivedAt?: number;
  /** Silenciada (W50): a marca no título e o item do "Mais opções" (FR-MUT-001). */
  mutedAt?: number;
};

const ChatPartnerCopySchema = ConversationSchema.pick({
  name: true,
  email: true,
  lastMessageId: true,
  archivedAt: true,
  mutedAt: true,
}).partial({ lastMessageId: true });

/**
 * Escuta `name`/`email` do meu resumo da conversa com `partnerUid` (`null`
 * sem resumo). Servido do cache quando a aba Conversas já escuta os resumos.
 */
export function subscribeChatPartnerCopy(
  uid: string,
  partnerUid: string,
  onData: (copy: ChatPartnerCopy | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeChatSummary(uid, chatIdFor(uid, partnerUid), onData, onError);
}

/** `name` e `lastMessageId` do meu resumo de qualquer conversa (`null` sem resumo). */
export function subscribeChatSummary(
  uid: string,
  chatId: string,
  onData: (copy: ChatPartnerCopy | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `conversations/${uid}/${chatId}`),
    snapshot => {
      const copy = ChatPartnerCopySchema.safeParse(snapshot.val());
      onData(copy.success ? copy.data : null);
    },
    onError,
  );
}

/** Escuta o meu contador de não lidas de uma conversa (0 quando o resumo não existe). */
export function subscribeUnreadCount(
  uid: string,
  partnerUid: string,
  onData: (count: number) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeChatUnreadCount(
    uid,
    chatIdFor(uid, partnerUid),
    onData,
    onError,
  );
}

/** O mesmo de `subscribeUnreadCount`, pelo id da conversa (também grupos). */
export function subscribeChatUnreadCount(
  uid: string,
  chatId: string,
  onData: (count: number) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `conversations/${uid}/${chatId}/unreadCount`),
    snapshot => {
      const count = ConversationSchema.shape.unreadCount.safeParse(
        snapshot.val(),
      );
      onData(count.success ? count.data : 0);
    },
    onError,
  );
}

/**
 * W17 sem `chatReads`: zera o meu contador de não lidas, sem ler antes (quem
 * chama já viu o contador acima de zero). Sem internet, zera o cache na hora.
 */
export async function markChatAsRead(partnerUid: string): Promise<void> {
  const user = requireUser();
  await markConversationAsRead(chatIdFor(user.uid, partnerUid));
}

/** W17 sem `chatReads`, pelo id da conversa (também grupos). */
export async function markConversationAsRead(
  chatId: string,
  withReadReceipt = false,
): Promise<void> {
  const user = requireUser();
  const write = (includesRead: boolean) =>
    update(
      ref(db),
      buildMarkAsReadUpdate({
        uid: user.uid,
        chatId,
        withReadReceipt: includesRead,
        serverTimestamp: serverTimestamp(),
      }),
    );
  try {
    await write(withReadReceipt);
  } catch (error) {
    // A minha visão estava defasada (o chat ficou somente leitura): o
    // contador ainda zera, sem o horário de leitura (W17, BR-PRS-011).
    if (!withReadReceipt || !isPermissionDenied(error)) {
      throw error;
    }
    await write(false);
  }
}

/**
 * `lastReadAt` de `readerUid` na conversa (A24), em tempo real; `undefined`
 * quando ainda não leu nada (ou o valor é inválido). Negado = o leitor ou eu
 * desligamos as confirmações, ou o chat ficou somente leitura.
 */
export function subscribeChatRead(
  chatId: string,
  readerUid: string,
  onData: (lastReadAt: number | undefined) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `chatReads/${chatId}/${readerUid}`),
    snapshot => {
      const parsed = ChatReadSchema.safeParse(snapshot.val());
      onData(parsed.success ? parsed.data.lastReadAt : undefined);
    },
    onError,
  );
}

/**
 * Decide se vale zerar o contador agora. Depois de uma falha (ex.: resumo
 * incompleto negado pelas regras), o valor local volta ao do servidor; só
 * tenta de novo quando chega uma mensagem nova (contador maior que o da falha),
 * para nunca gravar em loop.
 */
export function shouldResetUnread(
  unreadCount: number,
  failedAtCount: number | undefined,
): boolean {
  return (
    unreadCount > 0 &&
    (failedAtCount === undefined || unreadCount > failedAtCount)
  );
}

/**
 * Conversas 1:1 da lista, da mais recente para a mais antiga (empate pelo
 * nome). O nome vem do resumo (gravado pelo outro participante), senão da
 * cópia em `contacts`, senão um rótulo neutro: a conversa nunca some só por faltar o nome. Grupos (fase 3)
 * e ids que não são 1:1 comigo ficam de fora.
 */
export function toDirectConversations(
  uid: string,
  conversations: readonly Conversation[],
  contacts: readonly Contact[],
): DirectConversation[] {
  const contactsById = new Map(contacts.map(contact => [contact.id, contact]));
  const direct: DirectConversation[] = [];
  for (const conversation of conversations) {
    const peer = peerUid(conversation.id, uid);
    if (peer !== undefined) {
      const name =
        conversation.name ??
        contactsById.get(peer)?.name ??
        UNKNOWN_CONTACT_NAME;
      direct.push({ ...conversation, peerUid: peer, name });
    }
  }
  return direct.sort(
    (a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name),
  );
}

/**
 * Quantas conversas têm não lidas: o badge da aba conta conversas, não
 * mensagens (S-UNR-2), e não conta as arquivadas (BR-MSG-008, D-MSG-1) nem as
 * silenciadas (BR-MUT-004).
 */
export function countUnreadConversations(
  conversations: readonly Pick<
    Conversation,
    'unreadCount' | 'archivedAt' | 'mutedAt'
  >[],
): number {
  return conversations.filter(
    conversation =>
      conversation.unreadCount > 0 &&
      !isArchived(conversation) &&
      !isMuted(conversation),
  ).length;
}

/** Conversas da lista: 1:1 comigo ou de grupo (id sem `_`). */
const isListedChat = (uid: string, chatId: string) =>
  peerUid(chatId, uid) !== undefined || isGroupChatId(chatId);

/**
 * Quantas conversas (1:1 e grupos) têm não lidas, para o badge da aba; um
 * grupo conta como 1. Escuta só os resumos (sem contatos nem ordenação).
 */
export function subscribeUnreadConversationsCount(
  uid: string,
  onData: (count: number) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `conversations/${uid}`),
    ConversationSchema,
    conversations =>
      onData(
        countUnreadConversations(
          conversations.filter(conversation =>
            isListedChat(uid, conversation.id),
          ),
        ),
      ),
    onError,
  );
}

/**
 * `pinnedAt` e `archivedAt` de todas as conversas da lista, para o "Fixar"
 * do chat contar as fixadas (BR-PIN-003). O mesmo listener de
 * `conversations/me` da lista: sem leitura nova.
 */
export function subscribeChatPinStates(
  uid: string,
  onData: (states: PinState[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `conversations/${uid}`),
    ConversationSchema,
    conversations =>
      onData(
        conversations
          .filter(conversation => isListedChat(uid, conversation.id))
          .map(({ id, pinnedAt, archivedAt }) => ({ id, pinnedAt, archivedAt })),
      ),
    onError,
  );
}

/**
 * Resumos cuja última foi apagada para todos (W15): a mensagem sai da busca
 * nas carregadas, mesmo com o chat fechado (BR-SRC-010).
 */
function forgetDeletedLastMessages(
  uid: string,
  conversations: readonly Conversation[],
): void {
  for (const conversation of conversations) {
    if (conversation.lastMessageType === DELETED_PREVIEW_TYPE) {
      loadedMessages.forgetMessage(
        uid,
        conversation.id,
        conversation.lastMessageId,
      );
    }
  }
}

/** Escuta resumos e contatos; entrega a lista quando os dois já chegaram. */
export function subscribeConversations(
  uid: string,
  onData: (conversations: DirectConversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return combineSubscriptions<Conversation[], Contact[]>(
    (onList, onListError) =>
      subscribeList(
        ref(db, `conversations/${uid}`),
        ConversationSchema,
        conversations => {
          forgetDeletedLastMessages(uid, conversations);
          onList(conversations);
        },
        onListError,
      ),
    (onList, onListError) => subscribeContacts(uid, onList, onListError),
    (conversations, contacts) =>
      onData(toDirectConversations(uid, conversations, contacts)),
    onError,
  );
}

/** Nome do grupo quando o resumo não tem `name` (caso anômalo). */
export const UNNAMED_GROUP_NAME = 'Grupo';

/** Resumos de grupo (id sem `_`), com o nome do grupo gravado no resumo. */
export function toGroupConversations(
  conversations: readonly Conversation[],
): GroupConversation[] {
  return conversations
    .filter(conversation => isGroupChatId(conversation.id))
    .map(conversation => ({
      ...conversation,
      name: conversation.name ?? UNNAMED_GROUP_NAME,
    }));
}

/** Escuta os resumos de grupo do usuário (mesmo listener de `conversations/me`). */
export function subscribeGroupConversations(
  uid: string,
  onData: (conversations: GroupConversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `conversations/${uid}`),
    ConversationSchema,
    conversations => {
      forgetDeletedLastMessages(uid, conversations);
      onData(toGroupConversations(conversations));
    },
    onError,
  );
}
