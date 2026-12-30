// W31 — "Baixar meus dados" (FR-DEL-003, BR-DEL-014): monta no aparelho o
// conteúdo do arquivo com o que o usuário vê no app. Só leituras.

import { isArchived } from '../../lib/archive';
import {
  byMostRecent,
  byOldestPublishedAt,
  byOldestSentAt,
  directPartnerName,
  EXPORT_FORMAT,
  EXPORT_FORMAT_VERSION,
  LEFT_GROUP_MESSAGE_LIMIT,
  lastMessages,
  receivedScrapAuthorName,
  toExportDate,
  toExportedMessage,
  toExportedPost,
  toExportedRichProfile,
  visibleMessages,
  writtenScrapProfileName,
  writtenCommentPostName,
  type DataExport,
  type ExportCancellation,
  type ExportedConversation,
} from '../../lib/data-export';
import { UNSUPPORTED_MESSAGE_TEXT } from '../../lib/format';
import {
  groupPeopleUids,
  groupQueryStart,
  memberDisplayName,
} from '../../lib/group-chat';
import { chatIdFor, isGroupChatId, peerUid } from '../../lib/keys';
import { systemMessageText } from '../../lib/system-messages';
import { UserProfileSchema } from '../auth/auth.schema';
import {
  ConversationSchema,
  HiddenMessagesSchema,
  type Conversation,
  type Message,
} from '../chat/chat.schema';
import {
  BlockSchema,
  ContactRequestSchema,
  ContactSchema,
  SentRequestSchema,
  type Contact,
} from '../contacts/contacts.schema';
import { ChatMemberSchema, GroupSchema } from '../groups/group.schema';
import { PublicProfileSchema } from '../profile/profile.schema';
import { parseMyComments } from '../social/comments.schema';
import { parseWrittenScraps } from '../social/scraps.schema';
import { parseSocialProfile } from '../social/social-profile.schema';
import {
  parseShareVisits,
  parseVisitedOwnerUids,
} from '../social/visits.schema';
import {
  createPeopleReader,
  readActiveGroupHistory,
  readDirectHistory,
  readLeftGroupWindow,
  readMadeVisits,
  readMyPostPreview,
  readMyPosts,
  readReceivedScraps,
  readReceivedTestimonials,
  readValue,
  readValueIfAllowed,
  readWrittenScraps,
  readWrittenComments,
  readWrittenTestimonials,
  toEntries,
  type PeopleReader,
} from './export-reads';

/** Nome do grupo quando nem `chats` nem o resumo o trazem (caso anômalo). */
const UNNAMED_GROUP_NAME = 'Grupo';

type ExportContext = {
  myUid: string;
  contactsById: ReadonlyMap<string, Contact>;
  hiddenByChat: ReadonlyMap<string, ReadonlySet<string>>;
  people: PeopleReader;
  cancellation: ExportCancellation;
};

/** `hiddenMessages/me` lido uma vez, inteiro, e separado por conversa. */
function toHiddenByChat(value: unknown): Map<string, ReadonlySet<string>> {
  const hiddenByChat = new Map<string, ReadonlySet<string>>();
  if (value === null || typeof value !== 'object') {
    return hiddenByChat;
  }
  for (const [chatId, ids] of Object.entries(value)) {
    const parsed = HiddenMessagesSchema.safeParse(ids);
    if (parsed.success) {
      hiddenByChat.set(chatId, new Set(Object.keys(parsed.data)));
    }
  }
  return hiddenByChat;
}

const NO_HIDDEN: ReadonlySet<string> = new Set();

/** Tira das listas as pessoas com marcador de exclusão (as telas também não as mostram). */
async function withoutDeletedPeople<T extends { id: string }>(
  items: readonly T[],
  people: PeopleReader,
): Promise<T[]> {
  const markers = await Promise.all(
    items.map(item => people.isDeleted(item.id)),
  );
  return items.filter((_item, itemIndex) => !markers[itemIndex]);
}

async function exportDirectConversation(
  conversation: Conversation,
  partnerUid: string,
  context: ExportContext,
): Promise<ExportedConversation> {
  const history = await readDirectHistory(
    conversation.id,
    conversation.clearedAt,
    context.cancellation,
  );
  const contact = context.contactsById.get(partnerUid);
  const [isDeleted, publicName] = await Promise.all([
    context.people.isDeleted(partnerUid),
    contact === undefined
      ? Promise.resolve(undefined)
      : context.people.publicName(partnerUid),
  ]);
  const name = directPartnerName({
    isDeleted,
    publicName,
    contactName: contact?.name,
    summaryName: conversation.name,
  });
  const messages = visibleMessages(
    history,
    context.hiddenByChat.get(conversation.id) ?? NO_HIDDEN,
    conversation.clearedAt,
  ).map(message =>
    toExportedMessage(message, {
      myUid: context.myUid,
      nameOf: () => name,
      systemText: () => UNSUPPORTED_MESSAGE_TEXT,
    }),
  );
  return {
    type: 'direct',
    name,
    archived: isArchived(conversation),
    messages,
  };
}

/** Nome exibido de cada pessoa citada no grupo, resolvido antes de montar as mensagens. */
async function groupNames(
  groupId: string,
  messages: readonly Message[],
  activeMembers: ReadonlyMap<string, { name?: string }> | null,
  context: ExportContext,
): Promise<Map<string, string>> {
  const uids = groupPeopleUids(messages).filter(uid => uid !== context.myUid);
  const entries = await Promise.all(
    uids.map(async (uid): Promise<[string, string]> => {
      const contact = context.contactsById.get(uid);
      const [isDeleted, publicName, member] = await Promise.all([
        context.people.isDeleted(uid),
        contact === undefined
          ? Promise.resolve(undefined)
          : context.people.publicName(uid),
        // Quem saiu não lê a lista inteira: cada entrada por id (W31).
        activeMembers === null
          ? readValueIfAllowed(`chatMembers/${groupId}/${uid}`).then(value => {
              const parsed = ChatMemberSchema.safeParse(value);
              return parsed.success ? parsed.data : undefined;
            })
          : Promise.resolve(activeMembers.get(uid)),
      ]);
      const name = memberDisplayName({
        copiedName: member?.name,
        contactName: contact?.name,
        publicName,
        isDeleted,
      });
      return [uid, name];
    }),
  );
  return new Map(entries);
}

async function exportGroupConversation(
  conversation: Conversation,
  context: ExportContext,
): Promise<ExportedConversation | null> {
  const groupId = conversation.id;
  const membership = ChatMemberSchema.safeParse(
    await readValue(`chatMembers/${groupId}/${context.myUid}`),
  );
  // Sem a minha entrada a regra não deixa ler nada do grupo.
  if (!membership.success) {
    return null;
  }
  const { joinedAt, leftAt } = membership.data;
  const start = groupQueryStart(joinedAt, conversation.clearedAt);
  const group = GroupSchema.safeParse(await readValue(`chats/${groupId}`));
  const hasLeft = leftAt !== undefined;

  const history = hasLeft
    ? lastMessages(
        await readLeftGroupWindow(groupId, start, leftAt),
        LEFT_GROUP_MESSAGE_LIMIT,
      )
    : await readActiveGroupHistory(groupId, start, context.cancellation);
  context.cancellation.throwIfCancelled();
  const visible = visibleMessages(
    history,
    context.hiddenByChat.get(groupId) ?? NO_HIDDEN,
    conversation.clearedAt,
  );
  const activeMembers = hasLeft
    ? null
    : new Map(
        toEntries(await readValue(`chatMembers/${groupId}`), ChatMemberSchema).map(
          member => [member.id, member],
        ),
      );
  const names = await groupNames(groupId, visible, activeMembers, context);
  const nameOf = (uid: string) => names.get(uid) ?? '';
  return {
    type: 'group',
    name: group.success
      ? group.data.name
      : conversation.name ?? UNNAMED_GROUP_NAME,
    archived: isArchived(conversation),
    left: hasLeft,
    messages: visible.map(message =>
      toExportedMessage(message, {
        myUid: context.myUid,
        nameOf,
        systemText: system =>
          systemMessageText(system, context.myUid, nameOf).text,
      }),
    ),
  };
}

async function exportConversations(
  conversations: readonly Conversation[],
  context: ExportContext,
): Promise<ExportedConversation[]> {
  const exported: ExportedConversation[] = [];
  // Uma conversa por vez: o histórico de cada uma já é lido em sequência e
  // a geração cancelada para logo.
  for (const conversation of [...conversations].sort(byMostRecent)) {
    context.cancellation.throwIfCancelled();
    const partnerUid = peerUid(conversation.id, context.myUid);
    if (partnerUid !== undefined) {
      exported.push(
        await exportDirectConversation(conversation, partnerUid, context),
      );
    } else if (isGroupChatId(conversation.id)) {
      const group = await exportGroupConversation(conversation, context);
      if (group !== null) {
        exported.push(group);
      }
    }
  }
  return exported;
}

/** Nome público de um contato (só eles o leem); quem não é contato fica sem. */
const contactPublicName = (
  uid: string,
  context: Pick<ExportContext, 'contactsById' | 'people'>,
): Promise<string | undefined> =>
  context.contactsById.has(uid)
    ? context.people.publicName(uid)
    : Promise.resolve(undefined);

/** Recados recebidos e escritos (STEP-SOC-02, BR-SOC-015, W31 social). */
async function exportScraps(
  writtenValue: unknown,
  conversations: readonly Conversation[],
  context: ExportContext,
): Promise<DataExport['scraps']> {
  const [receivedScraps, writtenScraps] = await Promise.all([
    readReceivedScraps(context.myUid, context.cancellation),
    readWrittenScraps(parseWrittenScraps(writtenValue)),
  ]);
  context.cancellation.throwIfCancelled();
  const summaryNames = new Map(
    conversations.map(conversation => [conversation.id, conversation.name]),
  );
  const received = await Promise.all(
    receivedScraps.map(async scrap => {
      const [isDeleted, publicName] = await Promise.all([
        context.people.isDeleted(scrap.authorUid),
        contactPublicName(scrap.authorUid, context),
      ]);
      return {
        author: receivedScrapAuthorName({
          isDeleted,
          publicName,
          copiedName: scrap.authorName,
        }),
        sentAt: toExportDate(scrap.createdAt),
        text: scrap.text,
      };
    }),
  );
  const written = await Promise.all(
    writtenScraps.map(async scrap => {
      const [isDeleted, publicName] = await Promise.all([
        context.people.isDeleted(scrap.ownerUid),
        contactPublicName(scrap.ownerUid, context),
      ]);
      return {
        profile: writtenScrapProfileName({
          isDeleted,
          publicName,
          summaryName: summaryNames.get(chatIdFor(context.myUid, scrap.ownerUid)),
        }),
        sentAt: toExportDate(scrap.createdAt),
        text: scrap.text,
      };
    }),
  );
  return {
    received: received.sort(byOldestSentAt),
    written: written.sort(byOldestSentAt),
  };
}

/**
 * Depoimentos recebidos e escritos (STEP-SOC-03, BR-SOC-015, W31 social),
 * com os mesmos nomes dos recados.
 */
async function exportTestimonials(
  writtenValue: unknown,
  conversations: readonly Conversation[],
  context: ExportContext,
): Promise<DataExport['testimonials']> {
  const ownerUids =
    writtenValue !== null && typeof writtenValue === 'object'
      ? Object.keys(writtenValue)
      : [];
  const [receivedTestimonials, writtenTestimonials] = await Promise.all([
    readReceivedTestimonials(context.myUid),
    readWrittenTestimonials(context.myUid, ownerUids),
  ]);
  context.cancellation.throwIfCancelled();
  const summaryNames = new Map(
    conversations.map(conversation => [conversation.id, conversation.name]),
  );
  const received = await Promise.all(
    receivedTestimonials.map(async testimonial => {
      const [isDeleted, publicName] = await Promise.all([
        context.people.isDeleted(testimonial.authorUid),
        contactPublicName(testimonial.authorUid, context),
      ]);
      return {
        author: receivedScrapAuthorName({
          isDeleted,
          publicName,
          copiedName: testimonial.authorName,
        }),
        status: testimonial.status,
        sentAt: toExportDate(testimonial.createdAt),
        updatedAt: toExportDate(testimonial.updatedAt),
        text: testimonial.text,
      };
    }),
  );
  const written = await Promise.all(
    writtenTestimonials.map(async testimonial => {
      const [isDeleted, publicName] = await Promise.all([
        context.people.isDeleted(testimonial.ownerUid),
        contactPublicName(testimonial.ownerUid, context),
      ]);
      return {
        profile: writtenScrapProfileName({
          isDeleted,
          publicName,
          summaryName: summaryNames.get(
            chatIdFor(context.myUid, testimonial.ownerUid),
          ),
        }),
        status: testimonial.status,
        sentAt: toExportDate(testimonial.createdAt),
        updatedAt: toExportDate(testimonial.updatedAt),
        text: testimonial.text,
      };
    }),
  );
  return {
    received: received.sort(byOldestSentAt),
    written: written.sort(byOldestSentAt),
  };
}

/**
 * Comentários que escrevi (STEP-SOC-06, BR-SOC-015, W31 social): o dono da
 * postagem como o app mostra ("Você", contato, "Usuário excluído", resumo
 * 1:1, senão "Postagem de outra pessoa").
 */
async function exportComments(
  writtenValue: unknown,
  conversations: readonly Conversation[],
  context: ExportContext,
): Promise<DataExport['comments']> {
  const writtenComments = await readWrittenComments(parseMyComments(writtenValue));
  context.cancellation.throwIfCancelled();
  const summaryNames = new Map(
    conversations.map(conversation => [conversation.id, conversation.name]),
  );
  const written = await Promise.all(
    writtenComments.map(async comment => {
      const isMine = comment.postAuthorUid === context.myUid;
      const [isDeleted, publicName] = isMine
        ? [false, undefined]
        : await Promise.all([
            context.people.isDeleted(comment.postAuthorUid),
            contactPublicName(comment.postAuthorUid, context),
          ]);
      return {
        post: writtenCommentPostName({
          isMine,
          isDeleted,
          publicName,
          summaryName: summaryNames.get(chatIdFor(context.myUid, comment.postAuthorUid)),
        }),
        sentAt: toExportDate(comment.createdAt),
        text: comment.text,
      };
    }),
  );
  return written.sort(byOldestSentAt);
}

/**
 * Visitas (STEP-SOC-08, BR-SOC-015, W31 social): a minha escolha e as visitas
 * que fiz, com o perfil como o app mostra (como os recados que escrevi).
 */
async function exportVisits(
  settingsValue: unknown,
  visitedValue: unknown,
  conversations: readonly Conversation[],
  context: ExportContext,
): Promise<DataExport['visits']> {
  const madeVisits = await readMadeVisits(
    context.myUid,
    parseVisitedOwnerUids(visitedValue),
  );
  context.cancellation.throwIfCancelled();
  const summaryNames = new Map(
    conversations.map(conversation => [conversation.id, conversation.name]),
  );
  const made = await Promise.all(
    madeVisits.map(async visit => {
      const [isDeleted, publicName] = await Promise.all([
        context.people.isDeleted(visit.ownerUid),
        contactPublicName(visit.ownerUid, context),
      ]);
      return {
        profile: writtenScrapProfileName({
          isDeleted,
          publicName,
          summaryName: summaryNames.get(chatIdFor(context.myUid, visit.ownerUid)),
        }),
        visitedAt: toExportDate(visit.visitedAt),
      };
    }),
  );
  return {
    shareVisits: parseShareVisits(settingsValue),
    made: made.sort((firstVisit, secondVisit) =>
      firstVisit.visitedAt.localeCompare(secondVisit.visitedAt),
    ),
  };
}

/** Minhas postagens (STEP-SOC-04, BR-SOC-015, W31 social): com foto, a prévia. */
async function exportPosts(
  context: ExportContext,
): Promise<DataExport['posts']> {
  const posts = await readMyPosts(context.myUid, context.cancellation);
  const exported: DataExport['posts'] = [];
  // Uma prévia por vez: até 50 de ~54 KB; a geração cancelada para logo.
  for (const post of posts) {
    context.cancellation.throwIfCancelled();
    const preview =
      post.photo === undefined
        ? undefined
        : await readMyPostPreview(context.myUid, post.id);
    exported.push(toExportedPost(post, preview));
  }
  return exported.sort(byOldestPublishedAt);
}

/**
 * Lê tudo o que entra no arquivo (BR-DEL-014). Qualquer leitura que falha
 * rejeita a geração inteira; nada é gravado no banco.
 */
export async function collectMyData(
  myUid: string,
  cancellation: ExportCancellation,
  now: Date = new Date(),
): Promise<DataExport> {
  const [
    userValue,
    publicProfileValue,
    contactsValue,
    blocksValue,
    receivedValue,
    sentValue,
    conversationsValue,
    hiddenValue,
    socialProfileValue,
    writtenScrapsValue,
    writtenTestimonialsValue,
    writtenCommentsValue,
    visitSettingsValue,
    visitedValue,
  ] = await Promise.all([
    readValue(`users/${myUid}`),
    readValue(`publicProfiles/${myUid}`),
    readValue(`contacts/${myUid}`),
    readValue(`blocks/${myUid}`),
    readValue(`contactRequests/${myUid}`),
    readValue(`sentRequests/${myUid}`),
    readValue(`conversations/${myUid}`),
    readValue(`hiddenMessages/${myUid}`),
    readValue(`socialProfiles/${myUid}`),
    readValue(`socialOut/${myUid}/scraps`),
    readValue(`socialOut/${myUid}/testimonials`),
    readValue(`socialOut/${myUid}/comments`),
    readValue(`visitSettings/${myUid}`),
    readValue(`socialOut/${myUid}/visits`),
  ]);
  cancellation.throwIfCancelled();

  const people = createPeopleReader();
  const user = UserProfileSchema.safeParse(userValue);
  const publicProfile = PublicProfileSchema.safeParse(publicProfileValue);
  const [contacts, blocks, received, sent] = await Promise.all([
    withoutDeletedPeople(toEntries(contactsValue, ContactSchema), people),
    withoutDeletedPeople(toEntries(blocksValue, BlockSchema), people),
    withoutDeletedPeople(toEntries(receivedValue, ContactRequestSchema), people),
    withoutDeletedPeople(toEntries(sentValue, SentRequestSchema), people),
  ]);
  const contactNames = await Promise.all(
    contacts.map(contact => people.publicName(contact.id)),
  );
  const receivedNames = await Promise.all(
    received.map(request => people.publicName(request.id)),
  );
  const sentNames = await Promise.all(
    sent.map(request => people.publicName(request.id)),
  );
  cancellation.throwIfCancelled();

  const conversationList = toEntries(conversationsValue, ConversationSchema);
  const context: ExportContext = {
    myUid,
    contactsById: new Map(contacts.map(contact => [contact.id, contact])),
    hiddenByChat: toHiddenByChat(hiddenValue),
    people,
    cancellation,
  };
  const conversations = await exportConversations(conversationList, context);
  const scraps = await exportScraps(
    writtenScrapsValue,
    conversationList,
    context,
  );
  const testimonials = await exportTestimonials(
    writtenTestimonialsValue,
    conversationList,
    context,
  );
  const posts = await exportPosts(context);
  const comments = await exportComments(
    writtenCommentsValue,
    conversationList,
    context,
  );

  const visits = await exportVisits(
    visitSettingsValue,
    visitedValue,
    conversationList,
    context,
  );

  return {
    format: EXPORT_FORMAT,
    version: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    profile: {
      name: publicProfile.success
        ? publicProfile.data.name
        : user.success
        ? user.data.name
        : '',
      email: user.success ? user.data.email : '',
      photo: publicProfile.success ? publicProfile.data.photo ?? null : null,
    },
    richProfile: toExportedRichProfile(parseSocialProfile(socialProfileValue)),
    scraps,
    testimonials,
    posts,
    comments,
    visits,
    contacts: contacts
      .map((contact, contactIndex) => ({
        name: contactNames[contactIndex] ?? contact.name,
        email: contact.email,
        addedAt: toExportDate(contact.createdAt),
      }))
      .sort((firstContact, secondContact) =>
        firstContact.name.localeCompare(secondContact.name),
      ),
    blockedUsers: blocks.map(block => ({
      name: block.name,
      email: block.email,
      blockedAt: toExportDate(block.createdAt),
    })),
    requests: {
      received: received.map((request, requestIndex) => ({
        name: receivedNames[requestIndex] ?? request.name,
        email: request.email,
        receivedAt: toExportDate(request.createdAt),
      })),
      sent: sent.map((request, requestIndex) => ({
        name: sentNames[requestIndex] ?? request.name ?? '',
        email: request.email,
        sentAt: toExportDate(request.createdAt),
      })),
    },
    conversations,
  };
}
