import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import { readWriteDelay } from '../lib/read-receipts';
import {
  markConversationAsRead,
  shouldResetUnread,
} from '../modules/chat/chat.service';
import { useIsAppActive } from './useIsAppActive';
import { useIsConnected } from './useConnection';
import { useUnreadCount } from './useUnreadCount';

/**
 * W17 (BR-UNR-005, FR-PRS-003) só quando o usuário pode ver as mensagens:
 * lista carregada, tela em foco e app em primeiro plano. Grava ao abrir (e ao
 * voltar ao primeiro plano), a cada mensagem recebida (`newestIncomingId`) e
 * quando o contador sobe (o incremento pode chegar depois da mensagem), no
 * máximo 1 vez por segundo (S-PRS-8). `canWriteReadReceipt`: chat em que
 * posso enviar; senão só zera o contador (BR-PRS-011). Sem internet, o
 * `update` zera o cache local na hora e sincroniza depois, mas sem o horário
 * de leitura: na fila, o `serverTimestamp` seria a hora da sincronização e
 * marcaria como lidas mensagens que chegaram depois (✓✓ falso). Ao voltar a
 * conexão com o chat em vista, o horário é gravado.
 */
export function useMarkChatAsRead(
  chatId: string,
  isListReady: boolean,
  {
    canWriteReadReceipt,
    newestIncomingId,
  }: { canWriteReadReceipt: boolean; newestIncomingId: string | undefined },
) {
  const isFocused = useIsFocused();
  const isAppActive = useIsAppActive();
  const isConnected = useIsConnected();
  const withReadReceipt = canWriteReadReceipt && isConnected;
  const unread = useUnreadCount(chatId);
  // Contador da última tentativa que falhou; zera de novo ao reabrir o chat.
  const failedAtCount = useRef<number | undefined>(undefined);
  const lastWriteAt = useRef<number | undefined>(undefined);
  // O que já foi marcado nesta visita (esquecido ao sair de vista): a mensagem
  // recebida e se o horário de leitura foi junto (o acesso pode chegar depois).
  const writtenKey = useRef<string | undefined>(undefined);
  // Se o listener do contador falhar, tenta zerar uma vez mesmo sem saber o valor.
  const unreadCount =
    unread.status === 'ready' ? unread.data : unread.status === 'error' ? 1 : 0;
  const canSee = isListReady && isFocused && isAppActive;
  const needsReset = shouldResetUnread(unreadCount, failedAtCount.current);
  // Muda a cada mensagem recebida ou contador novo; volta ao reabrir ou
  // voltar ao primeiro plano (passa por `null`).
  const incomingKey = `${newestIncomingId ?? ''}|${withReadReceipt}`;
  const trigger =
    canSee && (needsReset || newestIncomingId !== undefined)
      ? `${incomingKey}|${needsReset ? unreadCount : ''}`
      : null;

  useEffect(() => {
    if (trigger === null) {
      writtenKey.current = undefined;
      return undefined;
    }
    // O contador voltou a 0 pela minha própria gravação: nada novo a marcar.
    if (!needsReset && writtenKey.current === incomingKey) {
      return undefined;
    }
    // Várias mensagens no mesmo segundo: o timer é refeito e sai 1 gravação.
    const timer = setTimeout(() => {
      lastWriteAt.current = Date.now();
      writtenKey.current = incomingKey;
      markConversationAsRead(chatId, withReadReceipt).catch(error => {
        failedAtCount.current = unreadCount;
        // Ação em segundo plano, sem mensagem na tela: tenta de novo na
        // próxima mensagem recebida ou ao reabrir o chat. Em dev só avisa.
        if (__DEV__) {
          console.warn('Não foi possível marcar como lida', error);
        } else {
          console.error(error);
        }
      });
    }, readWriteDelay(lastWriteAt.current, Date.now()));
    return () => clearTimeout(timer);
  }, [chatId, trigger, withReadReceipt, unreadCount, needsReset, incomingKey]);
}
