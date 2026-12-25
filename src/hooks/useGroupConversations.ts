import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { MessagePreview } from '../lib/format';
import { directoryMessageKey } from '../lib/group-directory';
import { groupListPreview, groupPreviewRequests } from '../lib/group-previews';
import type { GroupConversation } from '../modules/chat/chat.schema';
import { subscribeGroupConversations } from '../modules/chat/chat.service';
import {
  getGroupDirectorySnapshot,
  requestGroupMembers,
  requestGroupMessage,
  subscribeGroupDirectory,
} from '../modules/groups/group-directory.service';
import { useCurrentUser } from './useAuth';
import { useMemberLookup } from './useMemberIdentities';
import { useSubscription, type Subscribe } from './useSubscription';

/** Grupo pronto para a lista de Conversas, com a prévia já montada (§25.6). */
export type GroupListItem = GroupConversation & { preview: MessagePreview };

/**
 * Grupos do meu `conversations/me`, com a prévia de cada um. Pede ao
 * diretório só o que falta: o nome do autor e a mensagem de sistema.
 */
export function useGroupConversations() {
  const { uid } = useCurrentUser();
  const groups = useSubscription(
    useCallback<Subscribe<GroupConversation[]>>(
      (onData, onError) => subscribeGroupConversations(uid, onData, onError),
      [uid],
    ),
  );
  const directory = useSyncExternalStore(
    subscribeGroupDirectory,
    getGroupDirectorySnapshot,
  );
  const summaries = groups.status === 'ready' ? groups.data : undefined;

  useEffect(() => {
    summaries?.forEach(summary => {
      const requests = groupPreviewRequests(summary, uid, directory);
      if (requests.messageId !== undefined) {
        requestGroupMessage(summary.id, requests.messageId);
      }
      if (requests.memberUids.length > 0) {
        requestGroupMembers(summary.id, requests.memberUids);
      }
    });
  }, [summaries, uid, directory]);

  const peopleUids = useMemo(
    () => (summaries === undefined ? [] : previewPeople(summaries, directory)),
    [summaries, directory],
  );
  const nameOf = useMemberLookup(peopleUids);

  return useMemo(() => {
    if (groups.status !== 'ready') {
      return groups;
    }
    const data: GroupListItem[] = groups.data.map(summary => ({
      ...summary,
      preview: groupListPreview(
        summary,
        uid,
        directory,
        (memberUid, copiedName) => nameOf(memberUid, copiedName).name,
      ),
    }));
    return { ...groups, data };
  }, [groups, uid, directory, nameOf]);
}

/** Quem pode aparecer nas prévias: o autor e, nas de sistema, o ator e o alvo. */
function previewPeople(
  summaries: readonly GroupConversation[],
  directory: ReturnType<typeof getGroupDirectorySnapshot>,
): string[] {
  const uids = new Set<string>();
  for (const summary of summaries) {
    uids.add(summary.lastSenderUid);
    const message = directory.messages.get(
      directoryMessageKey(summary.id, summary.lastMessageId),
    );
    if (message?.targetUid !== undefined) {
      uids.add(message.targetUid);
    }
  }
  return [...uids];
}
