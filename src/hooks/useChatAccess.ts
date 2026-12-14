import { useSyncExternalStore } from 'react';
import { chatIdFor } from '../lib/keys';
import { sendRejectionKey } from '../lib/send-rejections';
import {
  chatAccess,
  getSendRejectionsSnapshot,
  subscribeSendRejections,
  type ChatAccess,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useContacts } from './useContacts';

/**
 * Se a conversa com `partnerUid` aceita mensagens ou é somente leitura
 * (FR-CON-001). Muda sozinho quando o contato é removido ou refeito. Enquanto
 * os contatos carregam (ou se a leitura falha), `unknown`/`open`: o campo
 * continua e as regras decidem o envio.
 */
export function useChatAccess(partnerUid: string): ChatAccess {
  const { uid } = useCurrentUser();
  const contacts = useContacts();
  const rejections = useSyncExternalStore(
    subscribeSendRejections,
    getSendRejectionsSnapshot,
  );

  if (contacts.status === 'loading') {
    return 'unknown';
  }
  if (contacts.status === 'error') {
    return 'open';
  }
  const contact =
    contacts.data.find(candidate => candidate.id === partnerUid) ?? null;
  return chatAccess(
    contact,
    rejections.get(sendRejectionKey(uid, chatIdFor(uid, partnerUid))),
  );
}
