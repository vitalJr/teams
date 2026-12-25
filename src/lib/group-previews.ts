// Prévia dos grupos na aba Conversas (screens.md §25.6, BR-GRP-014): o nome
// do autor e o texto das mensagens de sistema vêm de leituras por id
// (`group-directory`), feitas uma vez por sessão.

import type { MessagePreview } from './format';
import { groupConversationPreview } from './group-chat';
import {
  directoryMessageKey,
  type GroupDirectorySnapshot,
} from './group-directory';
import { isLastMessageHidden } from './hidden-messages';
import { systemMessageText } from './system-messages';

/** O que a prévia usa do resumo de um grupo. */
export type GroupSummary = {
  id: string;
  lastMessageId: string;
  lastMessage: string;
  lastMessageType: string;
  lastSenderUid: string;
  hiddenLastMessageId?: string;
};

/** Nome exibido de um membro do grupo, a partir da cópia lida (`undefined` sem ela). */
export type GroupNameOf = (
  uid: string,
  copiedName: string | undefined,
) => string;

/** As leituras que faltam para montar a prévia: entradas de membros e a mensagem de sistema. */
export function groupPreviewRequests(
  summary: GroupSummary,
  myUid: string,
  directory: GroupDirectorySnapshot,
): { memberUids: string[]; messageId?: string } {
  if (isLastMessageHidden(summary)) {
    return { memberUids: [] };
  }
  if (summary.lastMessageType !== 'system') {
    return {
      memberUids:
        summary.lastSenderUid === myUid ? [] : [summary.lastSenderUid],
    };
  }
  const message = directory.messages.get(
    directoryMessageKey(summary.id, summary.lastMessageId),
  );
  if (message === undefined) {
    return { memberUids: [], messageId: summary.lastMessageId };
  }
  return { memberUids: message === null ? [] : peopleOf(message, myUid) };
}

const peopleOf = (
  message: { senderUid: string; targetUid?: string },
  myUid: string,
): string[] =>
  [message.senderUid, message.targetUid].filter(
    (uid): uid is string => uid !== undefined && uid !== myUid,
  );

/**
 * Prévia do grupo. Enquanto o nome do autor não chega, o texto vai sem
 * prefixo; a de sistema fica vazia até a mensagem e os nomes chegarem.
 */
export function groupListPreview(
  summary: GroupSummary,
  myUid: string,
  directory: GroupDirectorySnapshot,
  nameOf: GroupNameOf,
): MessagePreview {
  const members = directory.members.get(summary.id);
  const isKnown = (uid: string) => members?.has(uid) === true;
  const displayName = (uid: string) => nameOf(uid, members?.get(uid)?.name);
  const lastMessage = {
    type: summary.lastMessageType,
    text: summary.lastMessage,
    senderUid: summary.lastSenderUid,
    isHidden: isLastMessageHidden(summary),
  };
  if (summary.lastMessageType !== 'system') {
    return groupConversationPreview(lastMessage, myUid, {
      authorName: isKnown(summary.lastSenderUid)
        ? displayName(summary.lastSenderUid)
        : undefined,
    });
  }
  const message = directory.messages.get(
    directoryMessageKey(summary.id, summary.lastMessageId),
  );
  const isReady =
    message !== undefined &&
    message !== null &&
    peopleOf(message, myUid).every(isKnown);
  return groupConversationPreview(lastMessage, myUid, {
    systemText: isReady
      ? systemMessageText(message, myUid, displayName).text
      : undefined,
  });
}
