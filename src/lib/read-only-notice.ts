// Escolha da variação do aviso da conversa somente leitura (screens.md §22.1).

/**
 * Ação ou status do aviso. `none` = só "Vocês não são mais contatos.", sem
 * botão: leituras ainda chegando, uma delas falhou, ou o resumo não tem e-mail.
 */
export type ReadOnlyNoticeVariant =
  | 'blockedByMe'
  | 'viewRequest'
  | 'requestSent'
  | 'sendRequest'
  | 'none';

/** Cada leitura vale `undefined` enquanto não chegou ou se falhou. */
export type ReadOnlyNoticeReads = {
  /** Existe `blocks/{eu}/{outro}`. */
  isBlockedByMe: boolean | undefined;
  /** Existe `contactRequests/{eu}/{outro}` (pedido dele para mim). */
  hasReceivedRequest: boolean | undefined;
  /** Existe `sentRequests/{eu}/{outro}` (pedido meu para ele). */
  hasSentRequest: boolean | undefined;
  /** `email` do resumo da conversa; `''` quando o resumo não tem e-mail. */
  summaryEmail: string | undefined;
};

/**
 * A primeira situação que vale decide o aviso (D29): eu bloqueei → pedido
 * dele → pedido meu → "Enviar pedido". Enquanto alguma leitura não chegou (ou
 * falhou), nenhuma ação: nunca mostrar uma ação errada (D30).
 */
export function readOnlyNoticeVariant({
  isBlockedByMe,
  hasReceivedRequest,
  hasSentRequest,
  summaryEmail,
}: ReadOnlyNoticeReads): ReadOnlyNoticeVariant {
  if (
    isBlockedByMe === undefined ||
    hasReceivedRequest === undefined ||
    hasSentRequest === undefined ||
    summaryEmail === undefined
  ) {
    return 'none';
  }
  if (isBlockedByMe) {
    return 'blockedByMe';
  }
  if (hasReceivedRequest) {
    return 'viewRequest';
  }
  if (hasSentRequest) {
    return 'requestSent';
  }
  return summaryEmail.trim() !== '' ? 'sendRequest' : 'none';
}
