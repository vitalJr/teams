import { useEffect, useRef } from 'react';
import { takeReturnedText } from '../modules/chat/chat.service';
import { useContacts } from './useContacts';

/**
 * Ao abrir a conversa, põe no campo o texto devolvido dela, se houver
 * (FR-DLV-005). Espera a lista de contatos para saber se a conversa é somente
 * leitura (contato removido): nesse caso o texto é descartado (BR-DLV-006).
 * Roda uma vez por abertura do chat; sair sem enviar perde o texto.
 */
export function useReturnedText(
  partnerUid: string,
  onReturned: (text: string) => void,
) {
  const contacts = useContacts();
  const isContact =
    contacts.status === 'ready'
      ? contacts.data.some(contact => contact.id === partnerUid)
      : undefined;
  const hasTaken = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (isContact === undefined || hasTaken.current) {
      return;
    }
    hasTaken.current = true;
    takeReturnedText(partnerUid, !isContact)
      .then(text => {
        if (text !== null && isMounted.current) {
          onReturned(text);
        }
      })
      .catch(error => console.error(error));
  }, [isContact, partnerUid, onReturned]);
}
