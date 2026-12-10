import {
  limitToLast,
  push,
  query,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { AppError } from '../../lib/errors';
import { chatIdFor } from '../../lib/keys';
import { subscribeList, type Unsubscribe } from '../../lib/realtime';
import { parseInput } from '../../lib/validation';
import { getProfile, requireUser } from '../auth/auth.service';
import type { Contact } from '../contacts/contacts.schema';
import {
  ConversationSchema,
  MessageSchema,
  MessageTextSchema,
  type Conversation,
  type Message,
} from './chat.schema';

const MESSAGES_PAGE_SIZE = 100;

type ChatPartner = Pick<Contact, 'id' | 'name' | 'email'>;

/** Grava a mensagem e atualiza o resumo da conversa dos dois lados, de forma atômica. */
export async function sendMessage(
  partner: ChatPartner,
  textInput: unknown,
): Promise<void> {
  const text = parseInput(MessageTextSchema, textInput);
  const user = requireUser();
  const profile = await getProfile(user.uid);

  const chatId = chatIdFor(user.uid, partner.id);
  const messageId = push(ref(db, `messages/${chatId}`)).key;
  if (messageId === null) {
    throw new AppError('unexpected', 'Não foi possível enviar a mensagem.');
  }

  await update(ref(db), {
    [`messages/${chatId}/${messageId}`]: {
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
}

/** Últimas mensagens da conversa, em ordem cronológica (ids do push são ordenados). */
export function subscribeMessages(
  uid: string,
  partnerUid: string,
  onData: (messages: Message[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const messagesQuery = query(
    ref(db, `messages/${chatIdFor(uid, partnerUid)}`),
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
