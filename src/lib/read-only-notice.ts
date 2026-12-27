// Escolha da variação do aviso da conversa somente leitura (screens.md §22.1).

/**
 * Ação ou status do aviso. `none` = só "Vocês não são mais contatos.", sem
 * botão: leituras ainda chegando, uma delas falhou, ou o resumo não tem e-mail.
 */
export type ReadOnlyNoticeVariant =
  | 'accountDeleted'
  | 'blockedByMe'
  | 'viewRequest'
  | 'requestSent'
  | 'sendRequest'
  | 'none';

/** Cada leitura vale `undefined` enquanto não chegou ou se falhou. */
export type ReadOnlyNoticeReads = {
  /**
   * Existe `deletedUsers/{outro}` (linha 0 do §22.1, S-DEL-3). Só `true` com o
   * marcador lido; enquanto não se sabe, `false` (nada muda sem marcador).
   */
  isAccountDeleted?: boolean;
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
 * A primeira situação que vale decide o aviso (D29): conta excluída (vence
 * tudo e não espera as outras leituras, S-DEL-3) → eu bloqueei → pedido
 * dele → pedido meu → "Enviar pedido". Enquanto alguma leitura não chegou (ou
 * falhou), nenhuma ação: nunca mostrar uma ação errada (D30).
 */
export function readOnlyNoticeVariant({
  isAccountDeleted = false,
  isBlockedByMe,
  hasReceivedRequest,
  hasSentRequest,
  summaryEmail,
}: ReadOnlyNoticeReads): ReadOnlyNoticeVariant {
  if (isAccountDeleted) {
    return 'accountDeleted';
  }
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
