import { useEffect } from 'react';
import { recordVisit } from '../modules/social/visits.service';
import { useCurrentUser } from './useAuth';
import { useServerNow } from './useConnection';

/**
 * W44: abrir o perfil social de um contato registra a visita, uma vez por
 * abertura (BR-SOC-010). Só grava com os dois compartilhando e no máximo
 * uma vez por hora; o resto é silencioso.
 */
export function useRecordVisit(ownerUid: string): void {
  const { uid } = useCurrentUser();
  const serverNow = useServerNow();

  useEffect(() => {
    recordVisit({ visitorUid: uid, ownerUid, serverNow });
  }, [uid, ownerUid, serverNow]);
}
