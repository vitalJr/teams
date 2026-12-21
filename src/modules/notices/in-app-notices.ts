import { messagePreview, truncatePreview } from '../../lib/format';
import type { NoticeEvent } from './notice-events';

/** Prévia do texto no aviso: até 100 caracteres visíveis + "…" (BR-PSH-001). */
export const NOTICE_PREVIEW_MAX_LENGTH = 100;

/** O que está acontecendo no app quando um evento chega. */
export type NoticeContext = {
  myUid: string;
  /** Contato do chat em foco (topo da navegação), ou `null`. */
  openChatPeerUid: string | null;
  /** Meus contatos atuais: quem eu bloqueei deixa de ser contato (W9). */
  contactIds: ReadonlySet<string>;
  /** Segundo plano, sem conexão ou logo depois da volta (FR-PSH-003, BR-PSH-006). */
  isQuiet: boolean;
  /** Faixa "Sem conexão" visível (D36). */
  isOfflineBannerVisible: boolean;
  /** ActionSheet, prévia de imagem, visualizador ou `Alert` aberto (BR-PSH-007). */
  isBlockingOverlayOpen: boolean;
};

/**
 * Ponto único da decisão "avisar ou não". O STEP-GRP-03 (grupos, BR-PSH-005)
 * e o STEP-MSG-04 (arquivadas, BR-PSH-002) estendem esta função.
 */
export function shouldShowNotice(
  event: NoticeEvent,
  context: NoticeContext,
): boolean {
  if (
    context.isQuiet ||
    context.isOfflineBannerVisible ||
    context.isBlockingOverlayOpen
  ) {
    return false;
  }
  if (event.kind !== 'message') {
    // Pedido recebido avisa em qualquer tela, até em Recebidos (BR-PSH-008).
    return true;
  }
  // Arquivada continua arquivada ao receber mensagem e não avisa, inclusive
  // as mensagens de sistema de grupo (BR-PSH-002, D-MSG-1).
  return (
    !event.isArchived &&
    event.senderUid !== context.myUid &&
    context.contactIds.has(event.peerUid) &&
    context.openChatPeerUid !== event.peerUid
  );
}

/** Para onde o toque no aviso leva. */
export type NoticeTarget =
  | { kind: 'chat'; contactId: string; name: string }
  | { kind: 'receivedRequests' };

export type NoticeLeading =
  | { kind: 'avatar'; name: string; uid: string; photo?: string }
  | { kind: 'icon'; icon: 'person-add-outline' | 'people-outline' };

/** Conteúdo do aviso (screens.md §19, tabela "Textos e destinos"). */
export type NoticeContent = {
  leading: NoticeLeading;
  title: string;
  text: string;
  textIcon?: 'image-outline';
  announcement: string;
  hint: string;
  target: NoticeTarget;
};

const CHAT_HINT = 'Abre a conversa.';
const REQUESTS_HINT = 'Abre os pedidos recebidos.';

/** Textos, ícones, anúncio e destino de um evento. */
export function noticeContentFor(event: NoticeEvent): NoticeContent {
  switch (event.kind) {
    case 'message': {
      const preview = messagePreview({
        type: event.messageType,
        text: truncatePreview(event.text, NOTICE_PREVIEW_MAX_LENGTH),
      });
      return {
        leading: {
          kind: 'avatar',
          name: event.name,
          uid: event.peerUid,
          photo: event.photo,
        },
        title: event.name,
        text: preview.text,
        textIcon: preview.icon,
        announcement: `Nova mensagem de ${event.name}: ${preview.spokenText}`,
        hint: CHAT_HINT,
        target: { kind: 'chat', contactId: event.peerUid, name: event.name },
      };
    }
    case 'requestReceived': {
      const text = `${event.name} quer adicionar você.`;
      return {
        leading: { kind: 'icon', icon: 'person-add-outline' },
        title: 'Novo pedido',
        text,
        announcement: `Novo pedido. ${text}`,
        hint: REQUESTS_HINT,
        target: { kind: 'receivedRequests' },
      };
    }
    case 'requestAccepted': {
      const text = `${event.name} aceitou seu pedido.`;
      return {
        leading: { kind: 'icon', icon: 'people-outline' },
        title: 'Pedido aceito',
        text,
        announcement: `Pedido aceito. ${text}`,
        hint: CHAT_HINT,
        target: {
          kind: 'chat',
          contactId: event.contactUid,
          name: event.name,
        },
      };
    }
  }
}
