/**
 * Decisões do botão "Novas mensagens" (FR-HIS-002). A lista do chat é
 * invertida: o deslocamento 0 é o fim da conversa (a mensagem mais recente).
 */

type NewestMessage = { id: string; senderUid: string };

/** O que fazer quando a mensagem mais recente da lista muda. */
export type NewestMessageAction = 'none' | 'scrollToEnd' | 'showNewMessages';

/**
 * Perto do fim = a até 1 tela dele (design: o botão só aparece "a mais de 1
 * tela do fim"). Antes de medir a lista, conta como fim.
 */
export function isNearEnd(
  scrollOffset: number,
  viewportHeight: number,
): boolean {
  return scrollOffset <= viewportHeight;
}

/**
 * Chegou uma mensagem nova embaixo? A minha sempre leva ao fim; a do outro
 * rola até ela só se eu já estiver perto do fim, senão mostra o botão.
 * Mensagens antigas carregadas por cima não mudam a mais recente.
 */
export function newestMessageAction(
  previousNewestId: string | undefined,
  newest: NewestMessage | undefined,
  myUid: string,
  isAtEnd: boolean,
): NewestMessageAction {
  if (newest === undefined || newest.id === previousNewestId) {
    return 'none';
  }
  if (previousNewestId === undefined) {
    return 'none';
  }
  if (newest.senderUid === myUid || isAtEnd) {
    return 'scrollToEnd';
  }
  return 'showNewMessages';
}
