import { useEffect } from 'react';
import { syncMyGroupSummaryName } from '../modules/groups/group.service';
import { useCurrentUser } from './useAuth';

/**
 * Quem saiu não recebe as renomeações no resumo (BR-GRP-011): com o chat
 * aberto, copia o nome atual do grupo quando ele difere.
 */
export function useLeftGroupNameSync(
  groupId: string,
  isLeft: boolean,
  groupName: string | undefined,
  summaryName: string | undefined,
) {
  const { uid } = useCurrentUser();
  useEffect(() => {
    if (
      !isLeft ||
      groupName === undefined ||
      summaryName === undefined ||
      groupName === summaryName
    ) {
      return;
    }
    syncMyGroupSummaryName(uid, groupId, groupName).catch(error =>
      console.error(error),
    );
  }, [uid, groupId, isLeft, groupName, summaryName]);
}
