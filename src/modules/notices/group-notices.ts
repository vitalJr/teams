// Avisos dentro do app de grupo (screens.md §19 [GRP-03] e §25.7, FR-PSH-001,
// BR-PSH-005): o resumo diz que chegou mensagem; aqui se lê o que falta para
// o texto (o nome do autor e, nas de sistema, o evento).

import { memberDisplayName } from '../../lib/group-chat';
import type { SystemMessageFields } from '../../lib/system-messages';
import type { GroupSummaryNoticeEvent } from './notice-events';

/** Mensagem de grupo pronta para o aviso: "{grupo} · {autor}" + texto. */
export type GroupMessageNotice = {
  kind: 'groupMessage';
  groupId: string;
  groupName: string;
  authorName: string;
  messageType: string;
  text: string;
  /** A mensagem me menciona: título "… mencionou você" (BR-MEN-006). */
  isMentionToMe?: boolean;
};

/** Sistema sobre mim, feita por outra pessoa: "{ator} adicionou você." / "{ator} criou o grupo.". */
export type GroupSystemNotice = {
  kind: 'groupSystem';
  groupId: string;
  groupName: string;
  text: string;
};

export type GroupNotice = GroupMessageNotice | GroupSystemNotice;

type GroupNoticeReaders = {
  /** Nome exibido de um membro (§25.1); a cópia do grupo é lida aqui. */
  nameOf: (groupId: string, memberUid: string) => Promise<string>;
  readMessage: (
    groupId: string,
    messageId: string,
  ) => Promise<SystemMessageFields | null>;
};

/**
 * O texto do aviso de sistema, só para "me adicionaram" e "criaram o grupo
 * comigo"; as outras (inclusive a minha remoção) não avisam (`null`).
 */
export function groupSystemNoticeText(
  message: SystemMessageFields,
  myUid: string,
  actorName: string,
): string | null {
  if (message.senderUid === myUid) {
    return null;
  }
  if (message.event === 'groupCreated') {
    return `${actorName} criou o grupo.`;
  }
  if (message.event === 'memberAdded' && message.targetUid === myUid) {
    return `${actorName} adicionou você.`;
  }
  return null;
}

/** Completa o evento do resumo; `null` quando a mensagem não deve avisar ou não pôde ser lida. */
export async function resolveGroupNotice(
  event: GroupSummaryNoticeEvent,
  myUid: string,
  readers: GroupNoticeReaders,
): Promise<GroupNotice | null> {
  if (event.messageType !== 'system') {
    return {
      kind: 'groupMessage',
      groupId: event.groupId,
      groupName: event.groupName,
      authorName: await readers.nameOf(event.groupId, event.senderUid),
      messageType: event.messageType,
      text: event.text,
      isMentionToMe: event.isMentionToMe,
    };
  }
  const message = await readers.readMessage(event.groupId, event.messageId);
  if (message === null) {
    return null;
  }
  const actorName = await readers.nameOf(event.groupId, message.senderUid);
  const text = groupSystemNoticeText(message, myUid, actorName);
  return text === null
    ? null
    : {
        kind: 'groupSystem',
        groupId: event.groupId,
        groupName: event.groupName,
        text,
      };
}

/**
 * Nome do autor no aviso, o mesmo do chat (§25.1, BR-GRP-015): lê a cópia em
 * `chatMembers`; sem cópia, perfil público ou dados de contato, "Membro do grupo".
 * Uma leitura que falha conta como sem cópia.
 */
export async function noticeMemberName(
  readEntry: () => Promise<{ name?: string } | null>,
  known: { contactName?: string; publicName?: string; isDeleted?: boolean },
): Promise<string> {
  const entry = await readEntry().catch(() => null);
  return memberDisplayName({ copiedName: entry?.name, ...known });
}
