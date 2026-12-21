import { useMemo } from 'react';
import { splitArchived } from '../lib/archive';
import { withPublicProfiles } from '../lib/public-profiles';
import type { DirectConversation } from '../modules/chat/chat.schema';
import { useContacts } from './useContacts';
import { usePendingArchive } from './useConversationArchive';
import { useConversations } from './useConversations';
import { usePublicProfiles } from './usePublicProfiles';
import type { SubscriptionResult } from './useSubscription';

export type ListedConversation = DirectConversation & { photo?: string };

const peerUid = (conversation: DirectConversation) => conversation.peerUid;

/**
 * Conversas separadas em lista principal e arquivadas (W18), do mesmo
 * listener de `conversations/me`, com nome e foto do perfil público dos
 * contatos atuais. A busca usa só a principal (BR-SRC-006).
 */
export function useConversationLists(): {
  main: SubscriptionResult<ListedConversation[]>;
  archived: SubscriptionResult<ListedConversation[]>;
} {
  const conversations = useConversations();
  // Só quem tem conversa e é contato atual: a conversa somente leitura fica
  // com o nome do resumo (BR-PRF-005), e assim nenhum listener é negado.
  const contacts = useContacts();
  const publicProfiles = usePublicProfiles(
    conversations.status === 'ready' && contacts.status === 'ready'
      ? conversations.data
          .map(peerUid)
          .filter(peerId =>
            contacts.data.some(contact => contact.id === peerId),
          )
      : [],
  );
  const pending = usePendingArchive();

  return useMemo(() => {
    if (conversations.status !== 'ready') {
      return { main: conversations, archived: conversations };
    }
    const { main, archived } = splitArchived(
      withPublicProfiles(conversations.data, publicProfiles, peerUid),
      pending,
    );
    return {
      main: { ...conversations, data: main },
      archived: { ...conversations, data: archived },
    };
  }, [conversations, publicProfiles, pending]);
}
