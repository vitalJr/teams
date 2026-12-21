import { StackActions } from '@react-navigation/native';
import { useInAppNotices } from '../hooks/useInAppNotices';
import type { NoticeTarget } from '../modules/notices/in-app-notices';
import { focusedChatContactId, navigationRef } from './navigationRef';

/** Abre o destino do aviso: o chat (outro chat aberto dá lugar ao novo) ou Pedidos → Recebidos. */
function openNoticeTarget(target: NoticeTarget): void {
  if (!navigationRef.isReady()) {
    return;
  }
  if (target.kind === 'receivedRequests') {
    navigationRef.navigate('Home', {
      screen: 'Requests',
      params: { segment: 'received' },
    });
    return;
  }
  // `navigate` voltaria a um chat mais abaixo na pilha trocando os parâmetros
  // dele; empilhar (ou trocar o chat do topo) abre sempre uma tela nova.
  const params = { contactId: target.contactId, name: target.name };
  const isChatOnTop = navigationRef.getCurrentRoute()?.name === 'Chat';
  navigationRef.dispatch(
    isChatOnTop
      ? StackActions.replace('Chat', params)
      : StackActions.push('Chat', params),
  );
}

/** Liga os avisos dentro do app à sessão logada (STEP-PSH-01). Não desenha nada. */
export function InAppNoticeWatcher() {
  useInAppNotices({
    getFocusedChatContactId: focusedChatContactId,
    openTarget: openNoticeTarget,
  });
  return null;
}
