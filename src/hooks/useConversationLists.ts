import { useMemo } from 'react';
import { splitArchived } from '../lib/archive';
import { withoutCleared } from '../lib/clear-conversation';
import { mergeConversations } from '../lib/conversation-list';
import { DELETED_USER_NAME } from '../lib/deleted-users';
import { hasMentionMark } from '../lib/mentions';
import { withPinFlags, withShownPins } from '../lib/pin';
import { withPublicProfiles } from '../lib/public-profiles';
import type { DirectConversation } from '../modules/chat/chat.schema';
import { isInBlockedList, useBlockedUsers } from './useBlockedUsers';
import { useContacts } from './useContacts';
import { usePendingArchive } from './useConversationArchive';
import { usePendingPin } from './useConversationPin';
import { useConversations } from './useConversations';
import {
  useDeletedUsers,
  useRecheckDeletedWhenRemoved,
} from './useDeletedUsers';
import {
  useGroupConversations,
  type GroupListItem,
} from './useGroupConversations';
import { usePublicProfiles } from './usePublicProfiles';
import type { SubscriptionResult } from './useSubscription';

export type ListedDirectConversation = DirectConversation & {
  kind: 'direct';
  photo?: string;
  /** Contato atual: só então o "digitando…" é lido (W27). */
  isContact: boolean;
  /** O outro tem marcador de exclusão: "Usuário excluído" (S-DEL-4). */
  isDeleted?: boolean;
} & PinFlags;
export type ListedGroupConversation = GroupListItem & {
  kind: 'group';
  /** Marca "@": menção a mim não vista, de quem eu não bloqueei (BR-MEN-007). */
  hasMention?: boolean;
} & PinFlags;
/**
 * `isPinned`: uma das fixadas do topo (BR-PIN-003); `isCleared`: apagada sem
 * mensagem nova, só fica na lista se fixada, sem prévia (Q-PIN-4 = A).
 */
type PinFlags = { isPinned?: boolean; isCleared?: boolean };
export type ListedConversation =
  | ListedDirectConversation
  | ListedGroupConversation;

const peerUid = (conversation: DirectConversation) => conversation.peerUid;

/**
 * Conversas 1:1 e grupos separados em lista principal e arquivadas (W18), dos
 * resumos de `conversations/me`, do mais recente para o mais antigo, com nome e
 * foto do perfil público dos contatos atuais, sem as apagadas sem mensagem
 * nova (W19). A busca usa só a principal (BR-SRC-006).
 */
export function useConversationLists(): {
  main: SubscriptionResult<ListedConversation[]>;
  archived: SubscriptionResult<ListedConversation[]>;
  /** As fixadas do topo, a fixada por último primeiro (BR-PIN-004); vazio enquanto carrega. */
  pinnedIds: readonly string[];
} {
  const conversations = useConversations();
  const groups = useGroupConversations();
  // Só quem tem conversa e é contato atual: a conversa somente leitura fica
  // com o nome do resumo (BR-PRF-005), e assim nenhum listener é negado.
  const contacts = useContacts();
  const contactIds = useMemo(
    () =>
      new Set(
        contacts.status === 'ready'
          ? contacts.data.map(contact => contact.id)
          : [],
      ),
    [contacts],
  );
  // Uma leitura por pessoa e por sessão (A27): o nome exibido, e com ele a
  // busca, passa a "Usuário excluído" (S-DEL-4).
  const deletedPeers = useDeletedUsers(
    conversations.status === 'ready' ? conversations.data.map(peerUid) : [],
  );
  // A exclusão tira o e-mail do resumo e o contato da lista: confere de novo.
  useRecheckDeletedWhenRemoved(
    conversations.status === 'ready'
      ? conversations.data
          .filter(conversation => conversation.email !== undefined)
          .map(peerUid)
      : undefined,
  );
  useRecheckDeletedWhenRemoved(
    contacts.status === 'ready'
      ? contacts.data.map(contact => contact.id)
      : undefined,
  );
  const publicProfiles = usePublicProfiles(
    conversations.status === 'ready'
      ? conversations.data.map(peerUid).filter(peerId => contactIds.has(peerId))
      : [],
  );
  const pending = usePendingArchive();
  const pendingPins = usePendingPin();
  const blockedUsers = useBlockedUsers();

  return useMemo(() => {
    if (conversations.status !== 'ready') {
      return { main: conversations, archived: conversations, pinnedIds: [] };
    }
    if (groups.status !== 'ready') {
      return { main: groups, archived: groups, pinnedIds: [] };
    }
    const direct = withPublicProfiles(
      conversations.data,
      publicProfiles,
      peerUid,
    ).map(conversation =>
      deletedPeers.has(conversation.peerUid)
        ? {
            ...conversation,
            name: DELETED_USER_NAME,
            photo: undefined,
            kind: 'direct' as const,
            isContact: false,
            isDeleted: true,
          }
        : {
            ...conversation,
            kind: 'direct' as const,
            isContact: contactIds.has(conversation.peerUid),
          },
    );
    const isBlockedByMe = (memberUid: string) =>
      isInBlockedList(blockedUsers, memberUid);
    const grouped = groups.data.map(group => ({
      ...group,
      kind: 'group' as const,
      hasMention: hasMentionMark(group, isBlockedByMe),
    }));
    const { main, archived } = splitArchived(
      withShownPins(
        mergeConversations<ListedConversation>(direct, grouped),
        pendingPins,
      ),
      pending,
    );
    // Apagada e sem mensagem nova: fora das duas listas (W19), menos a fixada.
    const pinned = withPinFlags(main);
    return {
      main: { ...conversations, data: pinned.data },
      archived: { ...conversations, data: withoutCleared(archived) },
      pinnedIds: pinned.pinnedIds,
    };
  }, [
    conversations,
    groups,
    publicProfiles,
    pending,
    pendingPins,
    contactIds,
    deletedPeers,
    blockedUsers,
  ]);
}
