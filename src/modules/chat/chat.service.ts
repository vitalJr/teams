import {
  limitToLast,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { chatIdFor } from '../../lib/keys';
import { subscribeList, type Unsubscribe } from '../../lib/realtime';
import { parseInput } from '../../lib/validation';
import { getMyProfile, requireUser } from '../auth/auth.service';
import type { Contact } from '../contacts/contacts.schema';
import {
  ConversationSchema,
  MessageSchema,
  MessageTextSchema,
  type Conversation,
  type Message,
  type MessageType,
} from './chat.schema';

/**
 * Mensagens lidas ao abrir o chat (as regras aceitam até 100). Passa a 50 no
 * STEP-HIS-01, junto com "carregar anteriores" (BR-HIS-001).
 */
export const MESSAGES_PAGE_SIZE = 100;

const TEXT_MESSAGE_TYPE: MessageType = 'text';

type ChatPartner = Pick<Contact, 'id' | 'name' | 'email'>;

/** Grava a mensagem e atualiza o resumo da conversa dos dois lados, de forma atômica. */
export async function sendMessage(
  partner: ChatPartner,
  textInput: unknown,
): Promise<void> {
  const text = parseInput(MessageTextSchema, textInput);
  const user = requireUser();
  const profile = await getMyProfile();

  const chatId = chatIdFor(user.uid, partner.id);
  const messageId = push(ref(db, `messages/${chatId}`)).key;
  if (messageId === null) {
    throw new AppError('unexpected', 'Não foi possível enviar a mensagem.');
  }

  try {
    await update(ref(db), {
      [`messages/${chatId}/${messageId}`]: {
        type: TEXT_MESSAGE_TYPE,
        senderUid: user.uid,
        text,
        createdAt: serverTimestamp(),
      },
      [`conversations/${user.uid}/${partner.id}`]: {
        name: partner.name,
        email: partner.email,
        lastMessage: text,
        updatedAt: serverTimestamp(),
      },
      [`conversations/${partner.id}/${user.uid}`]: {
        name: profile.name,
        email: profile.email,
        lastMessage: text,
        updatedAt: serverTimestamp(),
      },
    });
  } catch (error) {
    // As regras negam o envio quando o contato não existe mais dos dois lados
    // ou a conta do outro foi excluída: mensagem neutra, sem revelar o motivo.
    if (isPermissionDenied(error)) {
      throw new AppError(
        'message-not-allowed',
        'Não foi possível enviar a mensagem para este contato.',
      );
    }
    throw error;
  }
}

/**
 * Últimas mensagens da conversa, em ordem cronológica. As regras só liberam a
 * leitura por esta consulta (ordenada por `createdAt` e limitada).
 */
export function subscribeMessages(
  uid: string,
  partnerUid: string,
  onData: (messages: Message[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const messagesQuery = query(
    ref(db, `messages/${chatIdFor(uid, partnerUid)}`),
    orderByChild('createdAt'),
    limitToLast(MESSAGES_PAGE_SIZE),
  );
  return subscribeList(messagesQuery, MessageSchema, onData, onError);
}

/** Conversas do usuário, da mais recente para a mais antiga. */
export function subscribeConversations(
  uid: string,
  onData: (conversations: Conversation[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `conversations/${uid}`),
    ConversationSchema,
    conversations =>
      onData(conversations.sort((a, b) => b.updatedAt - a.updatedAt)),
    onError,
  );
}
