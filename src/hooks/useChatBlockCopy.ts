import { useCallback } from 'react';
import {
  subscribeChatPartnerCopy,
  type ChatPartnerCopy,
} from '../modules/chat/chat.service';
import { chatBlockCopy } from '../modules/contacts/contacts.service';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';
import { useSubscription, type Subscribe } from './useSubscription';

/**
 * Cópia (nome e e-mail) para bloquear pelo chat, com dados já carregados: o
 * resumo da conversa, senão o contato, senão `''` (write-sets W9). Sem
 * leitura na hora do toque, para não atrasar o bloqueio.
 */
export function useChatBlockCopy(partnerUid: string) {
  const { uid } = useCurrentUser();
  const contacts = useContacts();
  const summary = useSubscription(
    useCallback<Subscribe<ChatPartnerCopy | null>>(
      (onData, onError) =>
        subscribeChatPartnerCopy(uid, partnerUid, onData, onError),
      [uid, partnerUid],
    ),
  );
  const contact =
    contacts.status === 'ready'
      ? contacts.data.find(candidate => candidate.id === partnerUid)
      : undefined;
  return chatBlockCopy(
    summary.status === 'ready' ? summary.data : null,
    contact,
  );
}
