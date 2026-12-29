import { StackActions } from '@react-navigation/native';
import { useInAppNotices } from '../hooks/useInAppNotices';
import type { NoticeTarget } from '../modules/notices/in-app-notices';
import {
  focusedChatContactId,
  focusedGroupId,
  focusedPost,
  focusedScrapsOwnerUid,
  focusedTestimonialsOwnerUid,
  navigationRef,
} from './navigationRef';

/**
 * Abre o destino do aviso: o chat (outro chat aberto dá lugar ao novo),
 * Pedidos → Recebidos, Meus recados, Meus depoimentos em Pendentes ou a
 * Postagem comentada.
 */
export function openNoticeTarget(target: NoticeTarget): void {
  if (!navigationRef.isReady()) {
    return;
  }
  if (target.kind === 'myScraps') {
    // O título "Meus recados" vem da tela; o nome da rota não aparece.
    navigationRef.dispatch(
      StackActions.push('Scraps', { ownerUid: target.ownerUid, name: '' }),
    );
    return;
  }
  if (target.kind === 'myPendingTestimonials') {
    // O título "Meus depoimentos" vem da tela.
    navigationRef.dispatch(
      StackActions.push('Testimonials', {
        ownerUid: target.ownerUid,
        name: '',
        segment: 'pending',
      }),
    );
    return;
  }
  if (target.kind === 'post') {
    navigationRef.dispatch(
      StackActions.push('Post', { authorUid: target.authorUid, postId: target.postId }),
    );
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
  const topRoute = navigationRef.getCurrentRoute()?.name;
  const isChatOnTop = topRoute === 'Chat' || topRoute === 'GroupChat';
  if (target.kind === 'groupChat') {
    const params = { groupId: target.groupId, name: target.name };
    navigationRef.dispatch(
      isChatOnTop
        ? StackActions.replace('GroupChat', params)
        : StackActions.push('GroupChat', params),
    );
    return;
  }
  const params = { contactId: target.contactId, name: target.name };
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
    getFocusedGroupId: focusedGroupId,
    getFocusedScrapsOwnerUid: focusedScrapsOwnerUid,
    getFocusedTestimonialsOwnerUid: focusedTestimonialsOwnerUid,
    getFocusedPost: focusedPost,
    openTarget: openNoticeTarget,
  });
  return null;
}
