import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import {
  markChatAsRead,
  shouldResetUnread,
} from '../modules/chat/chat.service';
import { useIsAppActive } from './useIsAppActive';
import { useUnreadCount } from './useUnreadCount';

/**
 * Zera as não lidas (W17) só quando o usuário pode ver as mensagens: lista
 * carregada, tela em foco e app em primeiro plano. Segue o próprio contador
 * (e não a lista de mensagens), porque o incremento pode chegar depois da
 * mensagem: assim zera ao abrir, a cada mensagem recebida e quando o app volta.
 * Sem internet, o `update` zera o cache local na hora e sincroniza depois.
 */
export function useMarkChatAsRead(partnerUid: string, isListReady: boolean) {
  const isFocused = useIsFocused();
  const isAppActive = useIsAppActive();
  const unread = useUnreadCount(partnerUid);
  // Contador da última tentativa que falhou; zera de novo ao reabrir o chat.
  const failedAtCount = useRef<number | undefined>(undefined);
  // Se o listener do contador falhar, tenta zerar uma vez mesmo sem saber o valor.
  const unreadCount =
    unread.status === 'ready' ? unread.data : unread.status === 'error' ? 1 : 0;
  const canMark =
    isListReady &&
    isFocused &&
    isAppActive &&
    shouldResetUnread(unreadCount, failedAtCount.current);

  useEffect(() => {
    if (!canMark) {
      return;
    }
    markChatAsRead(partnerUid).catch(error => {
      failedAtCount.current = unreadCount;
      // Ação em segundo plano, sem mensagem na tela: tenta de novo na próxima
      // mensagem recebida ou ao reabrir o chat. Em dev só avisa.
      if (__DEV__) {
        console.warn('Não foi possível zerar as não lidas', error);
      } else {
        console.error(error);
      }
    });
  }, [partnerUid, canMark, unreadCount]);
}
