import { useEffect, useRef } from 'react';
import { takeReturnedText } from '../modules/chat/chat.service';
import type { ChatAccess } from '../modules/chat/chat.service';

/**
 * Ao abrir a conversa, põe no campo o texto devolvido dela, se houver
 * (FR-DLV-005). Espera saber se a conversa é somente leitura (o mesmo critério
 * do chat, S-DLV-9): nesse caso o texto é descartado (BR-DLV-006).
 * Roda uma vez por abertura do chat; sair sem enviar perde o texto.
 */
export function useReturnedText(
  partnerUid: string,
  access: ChatAccess,
  onReturned: (text: string) => void,
) {
  const hasTaken = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (access === 'unknown' || hasTaken.current) {
      return;
    }
    hasTaken.current = true;
    takeReturnedText(partnerUid, access === 'readOnly')
      .then(text => {
        if (text !== null && isMounted.current) {
          onReturned(text);
        }
      })
      .catch(error => console.error(error));
  }, [access, partnerUid, onReturned]);
}
