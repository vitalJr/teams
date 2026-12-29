import { useMemo } from 'react';
import { useBlockedUsers } from './useBlockedUsers';
import { useDeletedUsers } from './useDeletedUsers';

/**
 * Autores escondidos no conteúdo social (BR-SOC-012, Q-DM-19 = A): quem eu
 * bloqueei e quem tem conta excluída. Quem me bloqueou continua aparecendo:
 * o app não sabe (o bloqueio é secreto).
 */
export function useHiddenAuthorIds(
  authorIds: readonly string[],
): ReadonlySet<string> {
  const blockedUsers = useBlockedUsers();
  const deletedAuthors = useDeletedUsers(authorIds);
  return useMemo(() => {
    const hidden = new Set(deletedAuthors);
    if (blockedUsers.status === 'ready') {
      blockedUsers.data.forEach(blocked => hidden.add(blocked.id));
    }
    return hidden;
  }, [blockedUsers, deletedAuthors]);
}
