import {
  messagePreview,
  truncatePreview,
  type MessagePreview,
} from '../../lib/format';
import { commentNoticeTitle } from '../../lib/comments';
import type { GroupNotice } from './group-notices';
import type { NoticeEvent } from './notice-events';

/** Prévia do texto no aviso: até 100 caracteres visíveis + "…" (BR-PSH-001). */
export const NOTICE_PREVIEW_MAX_LENGTH = 100;

/** O que está acontecendo no app quando um evento chega. */
export type NoticeContext = {
  myUid: string;
  /** Contato do chat em foco (topo da navegação), ou `null`. */
  openChatPeerUid: string | null;
  /** Grupo do chat em foco, ou `null`. */
  openGroupId?: string | null;
  /** Dono da tela Recados em foco, ou `null` (Meus recados: sem faixa, Q-SOC-7 = A). */
  openScrapsOwnerUid?: string | null;
  /** Dono da tela Depoimentos em foco, em qualquer segmento, ou `null` (Q-SOC-7 = A). */
  openTestimonialsOwnerUid?: string | null;
  /** Postagem em foco (autor e id), ou `null` (a minha aberta: sem faixa, Q-SOC-7 = A). */
  openPost?: { authorUid: string; postId: string } | null;
  /** Quem eu bloqueei: no grupo não avisa (BR-PSH-002, FR-GRP-005). */
  blockedIds?: ReadonlySet<string>;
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
 * e o STEP-MSG-04 (arquivadas, BR-PSH-002) e o STEP-MUT-01 (silenciadas,
 * BR-MUT-003) estendem esta função.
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
  if (event.kind === 'groupSummary') {
    // No grupo o autor não precisa ser contato; quem eu bloqueei não avisa,
    // nem com menção (BR-MEN-002). A menção a mim fura o silêncio, não o
    // arquivar (BR-MEN-006, BR-MUT-006).
    return (
      !event.isArchived &&
      (!event.isMuted || event.isMentionToMe) &&
      event.senderUid !== context.myUid &&
      context.blockedIds?.has(event.senderUid) !== true &&
      context.openGroupId !== event.groupId
    );
  }
  if (event.kind === 'scrap') {
    // Com Meus recados visível, o recado entra ao vivo na lista (BR-SOC-013).
    return (
      event.authorUid !== context.myUid &&
      !event.isAuthorDeleted &&
      context.blockedIds?.has(event.authorUid) !== true &&
      context.openScrapsOwnerUid !== context.myUid
    );
  }
  if (event.kind === 'comment') {
    // Com a minha Postagem aberta, o comentário entra ao vivo (BR-SOC-013).
    return (
      event.authorUid !== context.myUid &&
      !event.isAuthorDeleted &&
      context.blockedIds?.has(event.authorUid) !== true &&
      !(
        context.openPost?.authorUid === event.ownerUid &&
        context.openPost.postId === event.postId
      )
    );
  }
  if (event.kind === 'testimonial') {
    // Com Meus depoimentos visível, o pendente entra ao vivo (BR-SOC-013).
    return (
      event.authorUid !== context.myUid &&
      !event.isAuthorDeleted &&
      context.blockedIds?.has(event.authorUid) !== true &&
      context.openTestimonialsOwnerUid !== context.myUid
    );
  }
  if (event.kind !== 'message') {
    // Pedido recebido avisa em qualquer tela, até em Recebidos (BR-PSH-008).
    return true;
  }
  // Arquivada continua arquivada ao receber mensagem e não avisa, inclusive
  // as mensagens de sistema de grupo (BR-PSH-002, D-MSG-1); silenciada também
  // não (BR-MUT-003).
  return (
    !event.isArchived &&
    !event.isMuted &&
    event.senderUid !== context.myUid &&
    context.contactIds.has(event.peerUid) &&
    context.openChatPeerUid !== event.peerUid
  );
}

/** Para onde o toque no aviso leva. */
export type NoticeTarget =
  | { kind: 'chat'; contactId: string; name: string }
  | { kind: 'groupChat'; groupId: string; name: string }
  | { kind: 'receivedRequests' }
  | { kind: 'myScraps'; ownerUid: string }
  | { kind: 'myPendingTestimonials'; ownerUid: string }
  | { kind: 'post'; authorUid: string; postId: string };

export type NoticeLeading =
  | {
      kind: 'avatar';
      name: string;
      uid: string;
      photo?: string;
      /** Selo "@" no canto do avatar: aviso de menção (design fase 6). */
      seal?: 'mention';
    }
  | { kind: 'icon'; icon: 'person-add-outline' | 'people-outline' };

/** Conteúdo do aviso (screens.md §19, tabela "Textos e destinos"). */
export type NoticeContent = {
  leading: NoticeLeading;
  /** Encolhe e corta com "…" primeiro. */
  title: string;
  /** Fim do título que fica sempre inteiro (" · {autor} mencionou você"). */
  titleFixed?: string;
  text: string;
  textIcon?: MessagePreview['icon'];
  announcement: string;
  hint: string;
  target: NoticeTarget;
};

const CHAT_HINT = 'Abre a conversa.';
const REQUESTS_HINT = 'Abre os pedidos recebidos.';
const SCRAPS_HINT = 'Abre seus recados.';
const TESTIMONIALS_HINT = 'Abre seus depoimentos pendentes.';
const POST_HINT = 'Abre a postagem.';
export const TESTIMONIAL_NOTICE_TEXT = 'Aguardando sua aprovação.';

/** Título do aviso de recado (design social §4). */
export const scrapNoticeTitle = (authorName: string) =>
  `Novo recado de ${authorName}`;

/** Título do aviso de depoimento pendente (design social §4). */
export const testimonialNoticeTitle = (authorName: string, isEdit: boolean) =>
  isEdit ? `${authorName} editou o depoimento` : `Novo depoimento de ${authorName}`;

/** O que vira aviso: os eventos prontos (o de grupo, depois de `resolveGroupNotice`). */
export type DisplayableNotice =
  | Exclude<NoticeEvent, { kind: 'groupSummary' }>
  | GroupNotice;

/** Textos, ícones, anúncio e destino de um evento. */
export function noticeContentFor(event: DisplayableNotice): NoticeContent {
  switch (event.kind) {
    case 'scrap': {
      const text = truncatePreview(event.text, NOTICE_PREVIEW_MAX_LENGTH);
      const title = scrapNoticeTitle(event.authorName);
      return {
        leading: {
          kind: 'avatar',
          name: event.authorName,
          uid: event.authorUid,
          photo: event.authorPhoto,
        },
        title,
        text,
        announcement: `${title}: ${text}`,
        hint: SCRAPS_HINT,
        target: { kind: 'myScraps', ownerUid: event.ownerUid },
      };
    }
    case 'comment': {
      const text = truncatePreview(event.text, NOTICE_PREVIEW_MAX_LENGTH);
      const title = commentNoticeTitle(event.authorName);
      return {
        leading: {
          kind: 'avatar',
          name: event.authorName,
          uid: event.authorUid,
          photo: event.authorPhoto,
        },
        title,
        text,
        announcement: `${title}: ${text}`,
        hint: POST_HINT,
        target: { kind: 'post', authorUid: event.ownerUid, postId: event.postId },
      };
    }
    case 'testimonial': {
      const title = testimonialNoticeTitle(event.authorName, event.isEdit);
      return {
        leading: {
          kind: 'avatar',
          name: event.authorName,
          uid: event.authorUid,
          photo: event.authorPhoto,
        },
        title,
        text: TESTIMONIAL_NOTICE_TEXT,
        announcement: `${title}. ${TESTIMONIAL_NOTICE_TEXT}`,
        hint: TESTIMONIALS_HINT,
        target: { kind: 'myPendingTestimonials', ownerUid: event.ownerUid },
      };
    }
    case 'groupMessage': {
      const preview = messagePreview({
        type: event.messageType,
        text: truncatePreview(event.text, NOTICE_PREVIEW_MAX_LENGTH),
      });
      if (event.isMentionToMe === true) {
        // "{grupo} · {autor} mencionou você: {texto}" (BR-MEN-006, Q-MEN-1 = A).
        return {
          leading: {
            kind: 'avatar',
            name: event.groupName,
            uid: event.groupId,
            seal: 'mention',
          },
          title: event.groupName,
          titleFixed: ` · ${event.authorName} mencionou você`,
          text: preview.text,
          textIcon: preview.icon,
          announcement: `${event.authorName} mencionou você no grupo ${event.groupName}: ${preview.spokenText}`,
          hint: CHAT_HINT,
          target: groupTarget(event),
        };
      }
      return {
        leading: { kind: 'avatar', name: event.groupName, uid: event.groupId },
        title: `${event.groupName} · ${event.authorName}`,
        text: preview.text,
        textIcon: preview.icon,
        announcement: `Nova mensagem no grupo ${event.groupName}, de ${event.authorName}: ${preview.spokenText}`,
        hint: CHAT_HINT,
        target: groupTarget(event),
      };
    }
    case 'groupSystem':
      return {
        leading: { kind: 'avatar', name: event.groupName, uid: event.groupId },
        title: event.groupName,
        text: event.text,
        announcement: `${event.groupName}: ${event.text}`,
        hint: CHAT_HINT,
        target: groupTarget(event),
      };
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

const groupTarget = (event: GroupNotice): NoticeTarget => ({
  kind: 'groupChat',
  groupId: event.groupId,
  name: event.groupName,
});
