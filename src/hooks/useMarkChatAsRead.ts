import { useIsFocused } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { markChatAsRead } from '../modules/chat/chat.service';

/** O app está em primeiro plano. */
function useIsAppActive(): boolean {
  const [isActive, setIsActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setIsActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return isActive;
}

/**
 * Zera as não lidas (W17) só quando o usuário pode ver as mensagens: lista
 * carregada, tela em foco e app em primeiro plano. Roda ao abrir, a cada nova
 * mensagem do outro participante e quando o app volta com o chat aberto.
 * `lastIncomingMessageId` é `undefined` enquanto a lista não está pronta.
 */
export function useMarkChatAsRead(
  partnerUid: string,
  lastIncomingMessageId: string | undefined,
) {
  const isFocused = useIsFocused();
  const isAppActive = useIsAppActive();
  const canMark =
    lastIncomingMessageId !== undefined && isFocused && isAppActive;

  useEffect(() => {
    if (!canMark) {
      return;
    }
    markChatAsRead(partnerUid).catch(error => {
      // Ação em segundo plano, sem mensagem na tela: o contador é zerado de novo
      // na próxima mensagem ou abertura. Em dev só avisa (sem internet é comum).
      if (__DEV__) {
        console.warn('Não foi possível zerar as não lidas', error);
      } else {
        console.error(error);
      }
    });
  }, [partnerUid, lastIncomingMessageId, canMark]);
}
