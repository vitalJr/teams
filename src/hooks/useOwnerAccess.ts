import { useBecameTrueWhileOpen } from './useBecameTrueWhileOpen';
import { useContacts } from './useContacts';
import { useDeletedUser, useWasDeletedWhileOpen } from './useDeletedUsers';

/**
 * Acesso a uma tela social filha de `ownerUid` (FR-SOC-002): conta excluída
 * ou contato removido, e se isso aconteceu com a tela aberta (para anunciar
 * uma vez, design social §10). Na minha própria tela, sempre com acesso.
 */
export function useOwnerAccess(ownerUid: string, isOwn: boolean) {
  const isOwnerDeleted = useDeletedUser(ownerUid, { isLive: !isOwn });
  const wasOwnerDeletedWhileOpen = useWasDeletedWhileOpen(isOwn ? '' : ownerUid);
  const contacts = useContacts();
  const isContactsKnown = isOwn || contacts.status === 'ready';
  const isFormerContact =
    !isOwn &&
    contacts.status === 'ready' &&
    !contacts.data.some(contact => contact.id === ownerUid);
  const wasRemovedWhileOpen = useBecameTrueWhileOpen(
    isContactsKnown ? isFormerContact : undefined,
  );
  return {
    isOwnerDeleted,
    wasOwnerDeletedWhileOpen,
    isFormerContact,
    wasRemovedWhileOpen,
  };
}
