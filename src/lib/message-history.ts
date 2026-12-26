type PagedMessage = { id: string; createdAt: number };

/**
 * Estado da borda de cima do chat (HistoryEdge): `more` ainda pode haver
 * mensagens anteriores; `start` é o início da conversa.
 */
export type HistoryEdgeStatus = 'more' | 'loading' | 'error' | 'start';

/** Mensagens anteriores à página em tempo real, já carregadas (BR-HIS-002). */
export type MessageHistory<M extends PagedMessage> = {
  older: readonly M[];
  /** Já pediu alguma página anterior: daí em diante nada carregado some da tela. */
  hasPaged: boolean;
  status: HistoryEdgeStatus;
};

export const INITIAL_HISTORY: MessageHistory<never> = {
  older: [],
  hasPaged: false,
  status: 'more',
};

/**
 * A ordem de `orderByChild('createdAt')` no Realtime Database: por `createdAt`
 * e, no empate, pela chave. A paginação depende disso para não pular nem
 * repetir mensagens com o mesmo `createdAt`.
 */
export function compareMessages(a: PagedMessage, b: PagedMessage): number {
  if (a.createdAt !== b.createdAt) {
    return a.createdAt - b.createdAt;
  }
  if (a.id === b.id) {
    return 0;
  }
  return a.id < b.id ? -1 : 1;
}

/** Une as listas em ordem cronológica, sem repetir ids; a versão de `newer` vence. */
export function mergeMessages<M extends PagedMessage>(
  base: readonly M[],
  newer: readonly M[],
): M[] {
  const byId = new Map(base.map(message => [message.id, message]));
  for (const message of newer) {
    byId.set(message.id, message);
  }
  return [...byId.values()].sort(compareMessages);
}

/**
 * A página em tempo real anda quando chega mensagem nova e a mais antiga dela
 * sai da consulta. Depois que o usuário carregou páginas anteriores, guarda o
 * que já veio, para não abrir um buraco entre as páginas.
 */
export function absorbLive<M extends PagedMessage>(
  history: MessageHistory<M>,
  live: readonly M[],
): MessageHistory<M> {
  if (!history.hasPaged) {
    return history;
  }
  return { ...history, older: mergeMessages(history.older, live) };
}

/**
 * A versão nova de uma mensagem já carregada (A14: editada ou apagada para
 * todos fora da página em tempo real). Sem ela no histórico, nada muda.
 */
export function replaceOlderMessage<M extends PagedMessage>(
  history: MessageHistory<M>,
  message: M,
): MessageHistory<M> {
  if (!history.older.some(olderMessage => olderMessage.id === message.id)) {
    return history;
  }
  return {
    ...history,
    older: history.older.map(olderMessage =>
      olderMessage.id === message.id ? message : olderMessage,
    ),
  };
}

export function startLoading<M extends PagedMessage>(
  history: MessageHistory<M>,
  live: readonly M[],
): MessageHistory<M> {
  return {
    older: mergeMessages(history.older, live),
    hasPaged: true,
    status: 'loading',
  };
}

export function pageLoaded<M extends PagedMessage>(
  history: MessageHistory<M>,
  page: { messages: readonly M[]; hasMore: boolean },
): MessageHistory<M> {
  return {
    ...history,
    older: mergeMessages(history.older, page.messages),
    status: page.hasMore ? 'more' : 'start',
  };
}

export function pageFailed<M extends PagedMessage>(
  history: MessageHistory<M>,
): MessageHistory<M> {
  return { ...history, status: 'error' };
}

/**
 * O que mostrar no topo. Antes de paginar, uma página em tempo real menor que
 * a página cheia já é a conversa inteira.
 */
export function historyEdgeStatus(
  history: MessageHistory<PagedMessage>,
  liveCount: number,
  pageSize: number,
): HistoryEdgeStatus {
  if (!history.hasPaged && liveCount < pageSize) {
    return 'start';
  }
  return history.status;
}

/**
 * Página anterior ao `cursor` (a mais antiga na tela). A consulta usa
 * `endAt(createdAt, chave)`, que inclui o próprio cursor: ele é descartado.
 * Veio mais que uma página (cursor incluído)? Então ainda pode haver anteriores.
 * `fetchedCount` conta os registros lidos, mesmo os que o Zod descartou.
 */
export function toOlderPage<M extends PagedMessage>(
  fetched: readonly M[],
  cursorId: string,
  fetchedCount: number,
  pageSize: number,
): { messages: M[]; hasMore: boolean } {
  return {
    messages: fetched.filter(message => message.id !== cursorId),
    hasMore: fetchedCount > pageSize,
  };
}

/**
 * Junta as mensagens ainda sem confirmação (envio otimista) às da conversa.
 * Quando o banco já tem a mensagem, a versão dele vence (hora do servidor,
 * FR-DLV-002); `delivery` diz como está o envio enquanto falta a confirmação
 * (`undefined` = confirmada).
 */
export function withPending<M extends PagedMessage, D>(
  messages: readonly M[],
  pending: readonly { message: M; delivery: D }[],
): (M & { delivery: D | undefined })[] {
  const deliveries = new Map(
    pending.map(entry => [entry.message.id, entry.delivery]),
  );
  return mergeMessages(
    pending.map(entry => entry.message),
    messages,
  ).map(message => ({ ...message, delivery: deliveries.get(message.id) }));
}
