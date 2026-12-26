import { useEffect, useState } from 'react';
import { readMyActiveGroupIds } from '../modules/groups/group.service';
import { NAME_GROUPS_READ_TIMEOUT_MS } from '../modules/profile/profile.service';
import { withTimeout } from '../lib/timeout';
import { useCurrentUser } from './useAuth';

/**
 * Grupos em que estou ativo, lidos ao abrir Editar perfil, para o "Salvar"
 * gravar a cópia do nome sem esperar (W2, BR-PRF-006). `undefined` enquanto
 * lê ou se a leitura falhar: o "Salvar" tenta ler na hora.
 */
export function useMyActiveGroupIds(): readonly string[] | undefined {
  const { uid } = useCurrentUser();
  const [groupIds, setGroupIds] = useState<readonly string[]>();

  useEffect(() => {
    let isCurrent = true;
    withTimeout(readMyActiveGroupIds(uid), NAME_GROUPS_READ_TIMEOUT_MS).then(
      found => {
        if (isCurrent) {
          setGroupIds(found);
        }
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [uid]);

  return groupIds;
}
