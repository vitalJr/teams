import { isArchived } from '../../lib/archive';
import { lastMessageMentionsMe } from '../../lib/mentions';
import { isMuted } from '../../lib/mute';
import type {
  Conversation,
  DirectConversation,
  GroupConversation,
} from '../chat/chat.schema';
import type {
  Contact,
  ContactRequest,
  SentRequest,
} from '../contacts/contacts.schema';
import type { CommentNoticeEvent } from './comment-notices';
import type { ScrapNoticeEvent } from './scrap-notices';
import type { TestimonialNoticeEvent } from './testimonial-notices';

// Eventos dos avisos dentro do app (STEP-PSH-01), tirados das mesmas listas
// em tempo real das telas, sem leitura nova no banco (§3 de push-notifications).

/** Nova mensagem 1:1 de outra pessoa (FR-PSH-001). */
export type MessageNoticeEvent = {
  kind: 'message';
  peerUid: string;
  senderUid: string;
  name: string;
  photo?: string;
  messageType: string;
  text: string;
  /** A conversa está arquivada: sem aviso (BR-PSH-002, D-MSG-1). */
  isArchived: boolean;
  /** A conversa está silenciada: sem aviso (BR-MUT-003). */
  isMuted: boolean;
};

/** Novo pedido recebido (FR-PSH-002). */
export type RequestReceivedNoticeEvent = {
  kind: 'requestReceived';
  fromUid: string;
  name: string;
};

/** Um pedido que eu enviei foi aceito pela outra pessoa (FR-PSH-002). */
export type RequestAcceptedNoticeEvent = {
  kind: 'requestAccepted';
  contactUid: string;
  name: string;
};

/**
 * Mensagem nova num grupo, ainda sem o nome do autor nem o texto de sistema:
 * `group-notices` completa antes de mostrar (FR-PSH-001, BR-PSH-005).
 */
export type GroupSummaryNoticeEvent = {
  kind: 'groupSummary';
  groupId: string;
  groupName: string;
  senderUid: string;
  messageId: string;
  messageType: string;
  text: string;
  isArchived: boolean;
  /** Silenciado: sem aviso, nem das mensagens de sistema sobre mim (BR-MUT-003, Q-MUT-4 = A). */
  isMuted: boolean;
  /** A mensagem me menciona: faixa própria, que fura o silêncio (BR-MEN-006, BR-MUT-006). */
  isMentionToMe: boolean;
};

export type NoticeEvent =
  | ScrapNoticeEvent
  | CommentNoticeEvent
  | TestimonialNoticeEvent
  | MessageNoticeEvent
  | RequestReceivedNoticeEvent
  | RequestAcceptedNoticeEvent
  | GroupSummaryNoticeEvent;

/** `undefined` = a lista ainda não chegou ou falhou: a próxima vira a base de novo. */
type Snapshot<T> = readonly T[] | undefined;

/** O resumo traz uma mensagem nova para mim: outro id e mais não lidas (edição e minhas mensagens não contam). */
function isNewIncomingMessage(
  previous: Conversation | undefined,
  current: Conversation,
): boolean {
  if (previous === undefined) {
    return current.unreadCount > 0;
  }
  return (
    current.lastMessageId !== previous.lastMessageId &&
    current.unreadCount > previous.unreadCount
  );
}

/**
 * Compara cada lista com a anterior e devolve só o que é novo. A primeira lista
 * de cada assinatura é a base: o que já existia ao abrir o app não gera
 * evento (BR-PSH-004).
 */
export function createNoticeEventTracker() {
  let conversationsById: Map<string, DirectConversation> | undefined;
  let groupsById: Map<string, GroupConversation> | undefined;
  let receivedIds: Set<string> | undefined;
  let contactIds: Set<string> | undefined;
  // Último pedido pendente visto com cada pessoa: um contato novo só é
  // "pedido aceito" se o pedido era meu, não um aceite feito por mim. Os dois
  // sentidos não ficam pendentes ao mesmo tempo (regras de `contactRequests`).
  const lastRequestDirection = new Map<string, 'sent' | 'received'>();

  return {
    conversations(list: Snapshot<DirectConversation>): MessageNoticeEvent[] {
      const previous = conversationsById;
      conversationsById =
        list === undefined
          ? undefined
          : new Map(list.map(conversation => [conversation.id, conversation]));
      if (previous === undefined || list === undefined) {
        return [];
      }
      return list
        .filter(conversation =>
          isNewIncomingMessage(previous.get(conversation.id), conversation),
        )
        .sort((older, newer) => older.updatedAt - newer.updatedAt)
        .map(conversation => ({
          kind: 'message',
          peerUid: conversation.peerUid,
          senderUid: conversation.lastSenderUid,
          name: conversation.name,
          messageType: conversation.lastMessageType,
          text: conversation.lastMessage,
          isArchived: isArchived(conversation),
          isMuted: isMuted(conversation),
        }));
    },

    /** O mesmo de `conversations`, para os resumos de grupo. */
    groups(list: Snapshot<GroupConversation>): GroupSummaryNoticeEvent[] {
      const previous = groupsById;
      groupsById =
        list === undefined
          ? undefined
          : new Map(list.map(group => [group.id, group]));
      if (previous === undefined || list === undefined) {
        return [];
      }
      return list
        .filter(group => isNewIncomingMessage(previous.get(group.id), group))
        .sort((older, newer) => older.updatedAt - newer.updatedAt)
        .map(group => ({
          kind: 'groupSummary',
          groupId: group.id,
          groupName: group.name,
          senderUid: group.lastSenderUid,
          messageId: group.lastMessageId,
          messageType: group.lastMessageType,
          text: group.lastMessage,
          isArchived: isArchived(group),
          isMuted: isMuted(group),
          isMentionToMe: lastMessageMentionsMe(group),
        }));
    },

    receivedRequests(
      list: Snapshot<ContactRequest>,
    ): RequestReceivedNoticeEvent[] {
      const previous = receivedIds;
      receivedIds =
        list === undefined
          ? undefined
          : new Set(list.map(request => request.id));
      list?.forEach(request =>
        lastRequestDirection.set(request.id, 'received'),
      );
      if (previous === undefined || list === undefined) {
        return [];
      }
      return list
        .filter(request => !previous.has(request.id))
        .sort((older, newer) => older.createdAt - newer.createdAt)
        .map(request => ({
          kind: 'requestReceived',
          fromUid: request.id,
          name: request.name || request.email,
        }));
    },

    sentRequests(list: Snapshot<SentRequest>): void {
      list?.forEach(request => lastRequestDirection.set(request.id, 'sent'));
    },

    contacts(list: Snapshot<Contact>): RequestAcceptedNoticeEvent[] {
      const previous = contactIds;
      contactIds =
        list === undefined
          ? undefined
          : new Set(list.map(contact => contact.id));
      if (list === undefined) {
        return [];
      }
      const added = list.filter(contact => !previous?.has(contact.id));
      const accepted =
        previous === undefined
          ? []
          : added.filter(
              contact => lastRequestDirection.get(contact.id) === 'sent',
            );
      added.forEach(contact => lastRequestDirection.delete(contact.id));
      return accepted.map(contact => ({
        kind: 'requestAccepted',
        contactUid: contact.id,
        name: contact.name || contact.email,
      }));
    },

    /** Uids dos meus contatos atuais (vazio enquanto não chegam). */
    contactIds(): ReadonlySet<string> {
      return contactIds ?? new Set();
    },
  };
}

export type NoticeEventTracker = ReturnType<typeof createNoticeEventTracker>;
