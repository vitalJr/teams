import { useCallback } from 'react';
import { combineSubscriptions } from '../lib/combine-subscriptions';
import { isPermissionDenied } from '../lib/errors';
import { groupQueryStart } from '../lib/group-chat';
import { switchSubscription } from '../lib/switch-subscription';
import type { Message } from '../modules/chat/chat.schema';
import { subscribeChatClearedAt } from '../modules/chat/chat.service';
import { subscribeHiddenChatMessages } from '../modules/chat/hidden-messages.service';
import type { ChatMember } from '../modules/groups/group.schema';
import {
  subscribeGroupMessages,
  subscribeMyMembership,
  type GroupWindow,
} from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';
import { useSubscription, type Subscribe } from './useSubscription';

/** Minha entrada, o meu `clearedAt`, a página do grupo e o que apaguei para mim. */
export type GroupLive = {
  entry: ChatMember | null;
  clearedAt: number | undefined;
  messages: Message[];
  hiddenIds: ReadonlySet<string>;
};

type Access = { entry: ChatMember | null; clearedAt: number | undefined };

/** A janela que a regra libera para a minha entrada (BR-GRP-003, BR-GRP-011). */
export const windowOf = (
  entry: Pick<ChatMember, 'joinedAt' | 'leftAt'>,
  clearedAt: number | undefined,
): GroupWindow => ({
  start: groupQueryStart(entry.joinedAt, clearedAt),
  leftAt: entry.leftAt,
});

const NO_MESSAGES: Message[] = [];

/**
 * A consulta depende da minha entrada e do `clearedAt`: quando mudam (saída,
 * remoção, readmissão, apagar conversa), ela é refeita com a forma nova. A
 * recusa da consulta antiga (`permission_denied`) não é erro para o usuário:
 * quem decide é a minha entrada ("Leituras do grupo", write-sets).
 */
const messagesFor =
  (groupId: string) =>
  ({ entry, clearedAt }: Access): Subscribe<Message[]> =>
  (onMessages, onMessagesError) => {
    if (entry === null) {
      onMessages(NO_MESSAGES);
      return () => undefined;
    }
    return subscribeGroupMessages(
      groupId,
      windowOf(entry, clearedAt),
      onMessages,
      error => {
        if (!isPermissionDenied(error)) {
          onMessagesError(error);
        }
      },
    );
  };

/**
 * Tudo o que o chat do grupo escuta para mostrar as mensagens. Só fica pronto
 * quando tudo chega: nada escondido ou de fora da janela aparece por um instante.
 */
export function useGroupLive(groupId: string) {
  const { uid } = useCurrentUser();
  return useSubscription(
    useCallback<Subscribe<GroupLive>>(
      (onData, onError) =>
        combineSubscriptions<
          Access & { messages: Message[] },
          ReadonlySet<string>
        >(
          (onPage, onPageError) =>
            switchSubscription<Access, Message[]>(
              (onAccess, onAccessError) =>
                combineSubscriptions<ChatMember | null, number | undefined>(
                  (onEntry, onEntryError) =>
                    subscribeMyMembership(uid, groupId, onEntry, onEntryError),
                  (onClearedAt, onClearedAtError) =>
                    subscribeChatClearedAt(
                      uid,
                      groupId,
                      onClearedAt,
                      onClearedAtError,
                    ),
                  (entry, clearedAt) => onAccess({ entry, clearedAt }),
                  onAccessError,
                ),
              messagesFor(groupId),
              (access, messages) => onPage({ ...access, messages }),
              onPageError,
            ),
          (onHidden, onHiddenError) =>
            subscribeHiddenChatMessages(uid, groupId, onHidden, onHiddenError),
          (page, hiddenIds) => onData({ ...page, hiddenIds }),
          onError,
        ),
      [uid, groupId],
    ),
  );
}
