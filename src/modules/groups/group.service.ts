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
  set,
  startAt,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { AppError, isPermissionDenied } from '../../lib/errors';
import { LEFT_GROUP_SEND_REJECTED } from '../../lib/group-chat';
import { leaveOutcome, otherActiveUids } from '../../lib/group-info';
import { isGroupChatId, toGroupId } from '../../lib/keys';
import { keepMentionsOf, type MessageMentions } from '../../lib/mentions';
import { toOlderPage } from '../../lib/message-history';
import { parseList, subscribeList, type Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import {
  MessageSchema,
  type Message,
  type MessageImage,
} from '../chat/chat.schema';
import { getMyProfile, retryIfMyNameWasStale } from '../auth/auth.service';
import { typingPath } from '../presence/typing.service';
import {
  ChatMemberSchema,
  GroupSchema,
  type ChatMember,
  type Group,
} from './group.schema';
import {
  buildCreateGroupUpdate,
  buildLeaveGroupUpdate,
  type NewGroupMember,
} from './group.writes';

/** Página do chat do grupo ativo, igual ao 1:1 (BR-HIS-001). */
export const GROUP_PAGE_SIZE = 50;

/** Quem saiu vê uma janela só, com as últimas 100 até a saída (Q-DM-5 = a). */
export const LEFT_WINDOW_SIZE = 100;

/** Sem conexão o `get()` não falha sozinho: desiste depois deste tempo. */
export const GROUP_READ_TIMEOUT_MS = 10000;

/** `chats/{groupId}`: nome atual (também para quem saiu, BR-GRP-011); `null` se ausente. */
export function subscribeGroup(
  groupId: string,
  onData: (group: Group | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `chats/${groupId}`),
    snapshot => {
      const parsed = GroupSchema.safeParse(snapshot.val());
      onData(parsed.success ? parsed.data : null);
    },
    onError,
  );
}

const toMember = (memberUid: string, value: unknown): ChatMember | null => {
  const parsed = ChatMemberSchema.safeParse(value);
  return parsed.success ? { ...parsed.data, id: memberUid } : null;
};

/**
 * A minha entrada no grupo (`null` sem entrada). Continua legível depois de
 * sair ou ser removido, então decide a forma das outras leituras.
 */
export function subscribeMyMembership(
  uid: string,
  groupId: string,
  onData: (entry: ChatMember | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `chatMembers/${groupId}/${uid}`),
    snapshot => onData(toMember(uid, snapshot.val())),
    onError,
  );
}

/** A lista inteira de membros: só para membro ativo (Q-DM-8 = B). */
export function subscribeGroupMembers(
  groupId: string,
  onData: (members: ChatMember[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return subscribeList(
    ref(db, `chatMembers/${groupId}`),
    ChatMemberSchema,
    onData,
    onError,
  );
}

/**
 * Uma entrada por id, para quem saiu (só quem dividiu o grupo comigo é
 * legível). Negada ou ausente → `null`: o app usa a reserva (Q-GRP-3 = A).
 */
export async function readGroupMember(
  groupId: string,
  memberUid: string,
): Promise<ChatMember | null> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `chatMembers/${groupId}/${memberUid}`)),
      GROUP_READ_TIMEOUT_MS,
    );
    return toMember(memberUid, snapshot.val());
  } catch (error) {
    if (isPermissionDenied(error)) {
      return null;
    }
    throw error;
  }
}

/**
 * Os membros que consigo ler (aba Conversas): a lista, se sou ativo; senão,
 * só as entradas pedidas, uma por uma (grupo de que saí).
 */
export async function readGroupMembers(
  groupId: string,
  memberUids: readonly string[],
): Promise<ChatMember[]> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `chatMembers/${groupId}`)),
      GROUP_READ_TIMEOUT_MS,
    );
    return parseList(snapshot, ChatMemberSchema);
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
  }
  const entries = await Promise.all(
    memberUids.map(memberUid => readGroupMember(groupId, memberUid)),
  );
  return entries.filter((entry): entry is ChatMember => entry !== null);
}

/** A janela que a regra libera: do início (`groupQueryStart`) até a saída, se saí. */
export type GroupWindow = { start: number; leftAt?: number };

/**
 * Página mais recente do grupo em tempo real (W12/W19, "Leituras do grupo"):
 * ativo → `startAt(start).limitToLast(50)`; quem saiu → `startAt(start)
 * .endAt(leftAt).limitToLast(100)`. Qualquer outra forma é negada.
 */
export function subscribeGroupMessages(
  groupId: string,
  window: GroupWindow,
  onData: (messages: Message[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const messagesQuery =
    window.leftAt === undefined
      ? query(
          ref(db, `messages/${groupId}`),
          orderByChild('createdAt'),
          startAt(window.start),
          limitToLast(GROUP_PAGE_SIZE),
        )
      : query(
          ref(db, `messages/${groupId}`),
          orderByChild('createdAt'),
          startAt(window.start),
          endAt(window.leftAt),
          limitToLast(LEFT_WINDOW_SIZE),
        );
  return subscribeList(messagesQuery, MessageSchema, onData, onError);
}

/**
 * Página anterior ao `cursor` para membro ativo (A13 em grupo): começa sempre
 * no início da janela; nada antes dele é pedido (BR-GRP-003).
 */
export async function loadOlderGroupMessages(
  groupId: string,
  start: number,
  cursor: Pick<Message, 'id' | 'createdAt'>,
): Promise<{ messages: Message[]; hasMore: boolean }> {
  const olderQuery = query(
    ref(db, `messages/${groupId}`),
    orderByChild('createdAt'),
    startAt(start),
    endAt(cursor.createdAt, cursor.id),
    limitToLast(GROUP_PAGE_SIZE + 1),
  );
  const snapshot = await withTimeout(get(olderQuery), GROUP_READ_TIMEOUT_MS);
  return toOlderPage(
    parseList(snapshot, MessageSchema),
    cursor.id,
    snapshot.size,
    GROUP_PAGE_SIZE,
  );
}

/** Uma mensagem por id (prévia de sistema e avisos, BR-GRP-014); `null` se ausente ou negada. */
export async function readGroupMessage(
  groupId: string,
  messageId: string,
): Promise<Message | null> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `messages/${groupId}/${messageId}`)),
      GROUP_READ_TIMEOUT_MS,
    );
    const parsed = MessageSchema.safeParse(snapshot.val());
    return parsed.success ? { ...parsed.data, id: messageId } : null;
  } catch (error) {
    if (isPermissionDenied(error)) {
      return null;
    }
    throw error;
  }
}

/**
 * Quem saiu não recebe renomeações no resumo (ninguém escreve nele): ao abrir
 * o chat, o dono copia o nome atual (a regra exige igualdade com `chats`).
 */
export function syncMyGroupSummaryName(
  uid: string,
  groupId: string,
  name: string,
): Promise<void> {
  return set(ref(db, `conversations/${uid}/${groupId}/name`), name);
}

/** Lista inteira de membros, lida na hora; `null` se a regra a nega (não sou ativo). */
export async function readMembersNow(groupId: string): Promise<ChatMember[] | null> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `chatMembers/${groupId}`)),
      GROUP_READ_TIMEOUT_MS,
    );
    return parseList(snapshot, ChatMemberSchema);
  } catch (error) {
    if (isPermissionDenied(error)) {
      return null;
    }
    throw error;
  }
}

/**
 * Destinatários do envio (W12): os outros membros ativos, lidos na hora. Sem
 * a lista (fui removido ou saí: a regra a nega) → `null`.
 */
export async function readActiveRecipients(
  uid: string,
  groupId: string,
): Promise<string[] | null> {
  const members = await readMembersNow(groupId);
  const me = members?.find(entry => entry.id === uid);
  if (members === null || me === undefined || me.leftAt !== undefined) {
    return null;
  }
  return otherActiveUids(members, uid);
}

export type GroupSendInput = {
  groupId: string;
  messageId: string;
  myUid: string;
  /** Outros membros ativos (sem mim). */
  recipients: readonly string[];
  text: string;
  /** Só imagem (W13 em grupo): miniatura, dimensões e a imagem completa. */
  image?: MessageImage & { fullImage: string };
  /** Só texto (STEP-MEN-01): uid → nome escrito, de membros ativos. */
  mentions?: MessageMentions;
};

/**
 * W12 (texto) e W13 em grupo (imagem): a mensagem, o anexo, o meu resumo e o
 * de cada membro ativo com +1 não lida e o fim do meu "digitando" (W27), num
 * único `update`. Sem `name` (só W20, W21 e W24 o gravam).
 */
export function buildGroupSendUpdate(
  input: GroupSendInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, recipients, text, image, mentions } =
    input;
  const type = image === undefined ? 'text' : 'image';
  const changes: Record<string, unknown> = {
    [`messages/${groupId}/${messageId}`]:
      image === undefined
        ? {
            type,
            senderUid: myUid,
            text,
            ...(mentions === undefined ? {} : { mentions }),
            createdAt: serverTimestamp(),
          }
        : {
            type,
            senderUid: myUid,
            ...(text === '' ? {} : { text }),
            image: {
              thumbnail: image.thumbnail,
              width: image.width,
              height: image.height,
            },
            createdAt: serverTimestamp(),
          },
  };
  if (image !== undefined) {
    changes[`attachments/${groupId}/${messageId}`] = image.fullImage;
  }
  const preview = (owner: string) => {
    const summary = `conversations/${owner}/${groupId}`;
    changes[`${summary}/lastMessageId`] = messageId;
    changes[`${summary}/lastMessage`] = text;
    changes[`${summary}/lastMessageType`] = type;
    changes[`${summary}/lastSenderUid`] = myUid;
    changes[`${summary}/updatedAt`] = serverTimestamp();
  };
  preview(myUid);
  changes[`conversations/${myUid}/${groupId}/unreadCount`] = 0;
  changes[typingPath(groupId, myUid)] = null;
  for (const recipient of recipients) {
    preview(recipient);
    changes[`conversations/${recipient}/${groupId}/unreadCount`] = increment(1);
    // Marca "@" no resumo de cada mencionado ativo (W12, BR-MEN-007), uma por pessoa.
    if (mentions?.[recipient] !== undefined) {
      changes[`conversations/${recipient}/${groupId}/lastMentionAt`] =
        serverTimestamp();
      changes[`conversations/${recipient}/${groupId}/lastMentionBy`] = myUid;
    }
  }
  return changes;
}

const notAMember = () =>
  new AppError('message-not-allowed', LEFT_GROUP_SEND_REJECTED);

/**
 * Grava a mensagem do grupo. A gravação começa na hora (ordem da fila). Se as
 * regras negam (ex.: um membro removido no mesmo instante), relê os membros e
 * grava de novo uma vez com o mesmo id; se eu saí, recusa definitiva com o
 * motivo (W12, §9).
 */
export async function writeGroupMessage(
  input: Omit<GroupSendInput, 'recipients'>,
  recipients: readonly string[] | null,
): Promise<void> {
  if (recipients === null) {
    throw notAMember();
  }
  try {
    await update(ref(db), buildGroupSendUpdate({ ...input, recipients }));
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
    const current = await readActiveRecipients(input.myUid, input.groupId);
    if (current === null) {
      throw notAMember();
    }
    // Mencionado que saiu antes do envio: a regra nega; vai sem a menção dele (§9).
    const mentions = keepMentionsOf(input.mentions, new Set(current));
    await update(
      ref(db),
      buildGroupSendUpdate({ ...input, mentions, recipients: current }),
    );
  }
}

const unexpected = () =>
  new AppError('unexpected', 'Ocorreu um erro inesperado. Tente novamente.');

/** `push().key` de `path`: id definitivo gerado no aparelho, sem rede. */
export function newPushKey(path: string): string {
  const key = push(ref(db, path)).key;
  if (key === null) {
    throw unexpected();
  }
  return key;
}

/**
 * Id de um grupo novo (W20, regra G2): `push(chats).key` com `_` → `-`, 20
 * caracteres. Gerado ao abrir "Nome do grupo", para o avatar já ter a cor final.
 */
export function newGroupId(): string {
  return toGroupId(newPushKey('chats'));
}

/**
 * Cria o grupo (W20, FR-GRP-001) num único `update`. O meu nome vem do perfil
 * em memória; se as regras negam por um nome velho (trocado em outro
 * aparelho), relê e grava de novo uma vez (write-sets W2).
 */
export async function createGroup(input: {
  myUid: string;
  groupId: string;
  name: string;
  members: readonly NewGroupMember[];
}): Promise<void> {
  const messageId = newPushKey(`messages/${input.groupId}`);
  const write = (myName: string) =>
    update(ref(db), buildCreateGroupUpdate({ ...input, messageId, myName }));
  const profile = await getMyProfile();
  try {
    await write(profile.name);
  } catch (error) {
    await retryIfMyNameWasStale(error, profile, fresh => write(fresh.name));
  }
}

/** Já não sou membro ativo: a saída não se aplica (ex.: removido no mesmo instante). */
const notActive = () =>
  new AppError('message-not-allowed', 'Você não faz mais parte deste grupo.');

/** W23 com os membros lidos agora: quem promover e quem recebe a prévia. */
async function writeLeave(myUid: string, groupId: string): Promise<void> {
  const members = await readMembersNow(groupId);
  const me = members?.find(member => member.id === myUid);
  if (members === null || me === undefined || me.leftAt !== undefined) {
    throw notActive();
  }
  const outcome = leaveOutcome(members, myUid);
  await update(
    ref(db),
    buildLeaveGroupUpdate({
      groupId,
      messageId: newPushKey(`messages/${groupId}`),
      myUid,
      otherActiveUids: otherActiveUids(members, myUid),
      nextAdminUid:
        outcome.kind === 'lastAdmin' ? outcome.nextAdminUid : undefined,
    }),
  );
}

/**
 * Sai do grupo (W23, FR-GRP-003, BR-GRP-005). Os membros são lidos na hora,
 * para promover o mais antigo só se eu ainda for o último administrador. Se
 * as regras negam (um membro saiu ou foi removido no mesmo instante), relê
 * e grava de novo uma vez.
 */
export async function leaveGroup(
  myUid: string,
  groupId: string,
): Promise<void> {
  try {
    await writeLeave(myUid, groupId);
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }
    await writeLeave(myUid, groupId);
  }
}

/**
 * Grupos em que estou ativo, para a cópia do nome no W2 (BR-PRF-006):
 * chaves de grupo de `conversations/{eu}` cuja minha entrada eu li e não tem
 * `leftAt`. Uma entrada que não consigo ler fica de fora (a regra negaria).
 */
export async function readMyActiveGroupIds(myUid: string): Promise<string[]> {
  const summaries = await get(ref(db, `conversations/${myUid}`));
  const groupIds = Object.keys(
    (summaries.val() as Record<string, unknown> | null) ?? {},
  ).filter(isGroupChatId);
  const entries = await Promise.all(
    groupIds.map(groupId => readGroupMember(groupId, myUid)),
  );
  return groupIds.filter((groupId, groupIndex) => {
    const entry = entries[groupIndex];
    return entry !== null && entry !== undefined && entry.leftAt === undefined;
  });
}
