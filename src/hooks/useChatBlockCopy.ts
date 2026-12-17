import { chatBlockCopy } from '../modules/contacts/contacts.service';
import { useChatPartnerCopy } from './useChatPartnerCopy';
import { useContacts } from './useContacts';

/**
 * Cópia (nome e e-mail) para bloquear pelo chat, com dados já carregados: o
 * resumo da conversa, senão o contato, senão `''` (write-sets W9). Sem
 * leitura na hora do toque, para não atrasar o bloqueio.
 */
export function useChatBlockCopy(partnerUid: string) {
  const contacts = useContacts();
  const summary = useChatPartnerCopy(partnerUid);
  const contact =
    contacts.status === 'ready'
      ? contacts.data.find(candidate => candidate.id === partnerUid)
      : undefined;
  return chatBlockCopy(
    summary.status === 'ready' ? summary.data : null,
    contact,
  );
}
