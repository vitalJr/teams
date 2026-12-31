import { useEffect, useRef } from 'react';
import { draftMentionsFrom, type DraftMention } from '../lib/mentions';
import { takeReturnedChatMessage } from '../modules/chat/chat.service';
import type { ChatAccess } from '../modules/chat/chat.service';

/**
 * Ao abrir a conversa, põe no campo o texto devolvido dela, se houver
 * (FR-DLV-005). Espera saber se a conversa é somente leitura (o mesmo critério
 * do chat, S-DLV-9): nesse caso o texto é descartado (BR-DLV-006).
 * Roda uma vez por abertura do chat; sair sem enviar perde o texto. Num
 * grupo, as menções do texto voltam ligadas (STEP-MEN-01).
 */
export function useReturnedText(
  chatId: string,
  access: ChatAccess,
  onReturned: (text: string, mentions: DraftMention[]) => void,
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
    takeReturnedChatMessage(chatId, access === 'readOnly')
      .then(returned => {
        if (returned !== null && isMounted.current) {
          onReturned(
            returned.text,
            draftMentionsFrom(returned.text, returned.mentions),
          );
        }
      })
      .catch(error => console.error(error));
  }, [access, chatId, onReturned]);
}
