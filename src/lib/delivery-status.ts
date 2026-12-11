/** Estado de envio de uma mensagem minha (glossário de message-delivery-status). */
export type DeliveryStatus = 'sending' | 'sent';

/** Só as minhas mensagens têm estado; sem confirmação do servidor, ainda está "enviando". */
export function deliveryStatusOf(
  message: { senderUid: string; isPending?: boolean },
  myUid: string,
): DeliveryStatus | undefined {
  if (message.senderUid !== myUid) {
    return undefined;
  }
  return message.isPending === true ? 'sending' : 'sent';
}

/** Texto acessível de cada estado (§11 dos requisitos). */
export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  sending: 'Enviando',
  sent: 'Enviada',
};

/** "Você, 14:06: Vou levar o notebook. Enviando." (components.md, MessageBubble). */
export function bubbleAccessibilityLabel(
  author: string,
  time: string,
  text: string,
  status: DeliveryStatus | undefined,
): string {
  const base = `${author}, ${time}: ${text}`;
  return status === undefined
    ? base
    : `${base}. ${DELIVERY_STATUS_LABEL[status]}.`;
}
