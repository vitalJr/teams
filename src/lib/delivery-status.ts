/** Estado de envio de uma mensagem minha (glossário de message-delivery-status). */
export type DeliveryStatus = 'sending' | 'sent' | 'read' | 'failed';

/** Minha mensagem ainda sem confirmação do servidor, com o que a falha permite. */
export type PendingDelivery = {
  status: 'sending' | 'failed';
  /** Motivo da recusa definitiva (ex.: permissão); `null` nos outros casos. */
  failureReason: string | null;
  canRetry: boolean;
  canDelete: boolean;
};

/**
 * Só as minhas mensagens têm estado; confirmada pelo servidor = "enviada" e,
 * quando `isRead` diz que quem conta já a leu, "lida" (FR-PRS-003). Apagada
 * para todos não tem estado (screens.md §30.3).
 */
export function deliveryStatusOf(
  message: {
    senderUid: string;
    createdAt: number;
    delivery?: PendingDelivery;
    deletedAt?: number;
  },
  myUid: string,
  isRead: (createdAt: number) => boolean = () => false,
): DeliveryStatus | undefined {
  if (message.senderUid !== myUid || message.deletedAt !== undefined) {
    return undefined;
  }
  if (message.delivery !== undefined) {
    return message.delivery.status;
  }
  return isRead(message.createdAt) ? 'read' : 'sent';
}

/** Linha abaixo do balão com falha (components.md, MessageBubble). */
const FAILED_RETRY_TEXT = 'Não enviada. Toque para tentar de novo.';

/** Texto da linha de falha: o motivo da recusa ou o convite a tentar de novo. */
export function failureLineText(failureReason: string | null): string {
  return failureReason ?? FAILED_RETRY_TEXT;
}

/** Texto acessível de cada estado (§11 dos requisitos). */
export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  sending: 'Enviando',
  sent: 'Enviada',
  read: 'Lida',
  failed: 'Falha no envio, toque para tentar de novo',
};

/**
 * "Você, 14:06: Vou levar o notebook. Enviando." (components.md, MessageBubble).
 * Recusada sem nova tentativa: "…. Falha no envio: {motivo}".
 */
export function bubbleAccessibilityLabel(
  author: string,
  time: string,
  text: string,
  status: DeliveryStatus | undefined,
  failureReason: string | null = null,
  isEdited = false,
): string {
  // ", editada" antes do status (screens.md §24.2).
  const base = `${author}, ${time}: ${text}${isEdited ? ', editada' : ''}`;
  if (status === undefined) {
    return base;
  }
  if (status === 'failed' && failureReason !== null) {
    return `${base}. Falha no envio: ${failureReason}`;
  }
  return `${base}. ${DELIVERY_STATUS_LABEL[status]}.`;
}
