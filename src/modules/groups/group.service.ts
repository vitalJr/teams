import {
  endAt,
  get,
  increment,
  limitToLast,
  onValue,
  orderByChild,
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
import { toOlderPage } from '../../lib/message-history';
import { parseList, subscribeList, type Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import {
  MessageSchema,
  type Message,
  type MessageImage,
} from '../chat/chat.schema';
import {
  ChatMemberSchema,
  GroupSchema,
  type ChatMember,
  type Group,
} from './group.schema';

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

/**
 * Destinatários do envio (W12): os outros membros ativos, lidos na hora. Sem
 * a lista (fui removido ou saí: a regra a nega) → `null`.
 */
export async function readActiveRecipients(
  uid: string,
  groupId: string,
): Promise<string[] | null> {
  try {
    const snapshot = await withTimeout(
      get(ref(db, `chatMembers/${groupId}`)),
      GROUP_READ_TIMEOUT_MS,
    );
    const members = parseList(snapshot, ChatMemberSchema);
    const me = members.find(entry => entry.id === uid);
    if (me === undefined || me.leftAt !== undefined) {
      return null;
    }
    return members
      .filter(entry => entry.id !== uid && entry.leftAt === undefined)
      .map(entry => entry.id);
  } catch (error) {
    if (isPermissionDenied(error)) {
      return null;
    }
    throw error;
  }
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
};

/**
 * W12 (texto) e W13 em grupo (imagem): a mensagem, o anexo, o meu resumo e o
 * de cada membro ativo com +1 não lida, num único `update`. Sem `typing` (sem
 * regra até o PRS-02) e sem `name` (só W20, W21 e W24 o gravam).
 */
export function buildGroupSendUpdate(
  input: GroupSendInput,
): Record<string, unknown> {
  const { groupId, messageId, myUid, recipients, text, image } = input;
  const type = image === undefined ? 'text' : 'image';
  const changes: Record<string, unknown> = {
    [`messages/${groupId}/${messageId}`]:
      image === undefined
        ? { type, senderUid: myUid, text, createdAt: serverTimestamp() }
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
  for (const recipient of recipients) {
    preview(recipient);
    changes[`conversations/${recipient}/${groupId}/unreadCount`] = increment(1);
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
    await update(
      ref(db),
      buildGroupSendUpdate({ ...input, recipients: current }),
    );
  }
}
