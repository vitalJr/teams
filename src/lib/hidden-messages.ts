// "Apagar para mim" (FR-MSG-004, BR-MSG-009).

/** Mensagens do chat sem as que apaguei para mim, na mesma ordem. */
export function withoutHiddenMessages<T extends { id: string }>(
  messages: readonly T[],
  hiddenIds: ReadonlySet<string>,
): readonly T[] {
  if (hiddenIds.size === 0) {
    return messages;
  }
  return messages.filter(message => !hiddenIds.has(message.id));
}

/**
 * A última mensagem do resumo foi apagada por mim: a prévia em Conversas fica
 * sem texto até chegar outra (BR-MSG-009).
 */
export function isLastMessageHidden(summary: {
  lastMessageId: string;
  hiddenLastMessageId?: string;
}): boolean {
  return summary.hiddenLastMessageId === summary.lastMessageId;
}

/**
 * W16 num único `update`: a entrada em `hiddenMessages` e, só se a mensagem é
 * a última do meu resumo, a marca para a prévia. Sem resumo, sem marca (o
 * update inteiro seria negado).
 */
export function buildHideMessageUpdate({
  uid,
  chatId,
  messageId,
  summaryLastMessageId,
}: {
  uid: string;
  chatId: string;
  messageId: string;
  summaryLastMessageId: string | null;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`hiddenMessages/${uid}/${chatId}/${messageId}`]: true,
  };
  if (summaryLastMessageId === messageId) {
    changes[`conversations/${uid}/${chatId}/hiddenLastMessageId`] = messageId;
  }
  return changes;
}

/**
 * Com mensagens escondidas, decide pelo que foi carregado e não só pelo que
 * aparece: "conversa nova" só sem nada carregado ou com tudo escondido e sem
 * anteriores; tudo escondido e ainda há anteriores → buscar a próxima página.
 */
export function hiddenAwareChatState({
  visibleCount,
  loadedCount,
  edge,
}: {
  /** Mensagens na tela (sem as escondidas, com as pendentes). */
  visibleCount: number;
  /** Mensagens carregadas do servidor, inclusive as escondidas. */
  loadedCount: number;
  edge: 'start' | 'more' | 'loading' | 'error';
}): { isEmpty: boolean; needsOlder: boolean } {
  const isAllHidden = visibleCount === 0 && loadedCount > 0;
  return {
    isEmpty: visibleCount === 0 && (loadedCount === 0 || edge === 'start'),
    needsOlder: isAllHidden && edge === 'more',
  };
}
