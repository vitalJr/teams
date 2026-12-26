import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { afterClearedAt } from '../lib/clear-conversation';
import {
  hiddenAwareChatState,
  withoutHiddenMessages,
} from '../lib/hidden-messages';
import {
  absorbLive,
  historyEdgeStatus,
  INITIAL_HISTORY,
  mergeMessages,
  pageFailed,
  pageLoaded,
  replaceOlderMessage,
  startLoading,
  withPending,
  type MessageHistory,
} from '../lib/message-history';
import { TimeoutError } from '../lib/timeout';
import type { Message } from '../modules/chat/chat.schema';
import { useIsConnected } from './useConnection';
import type { PendingMessage } from './useOutbox';
import {
  useForgetDeletedImages,
  useRecentOlderMessages,
} from './useRecentOlderMessages';

type OlderPage = { messages: Message[]; hasMore: boolean };

export type TimelineInput = {
  /** A conversa (1:1 ou grupo), para os listeners por id (A14). */
  chatId: string;
  isLiveReady: boolean;
  /** Página em tempo real (referência estável enquanto não muda). */
  liveMessages: Message[];
  hiddenIds: ReadonlySet<string>;
  /**
   * Só mensagens com `createdAt` maior que este valor (apagar conversa no 1:1;
   * início da janela − 1 no grupo). Mudou: o histórico recomeça.
   */
  startsAfter: number | undefined;
  pending: readonly PendingMessage[];
  pageSize: number;
  /** `false`: sem "carregar mais antigas" (quem saiu do grupo, Q-DM-5 = a). */
  canLoadOlder: boolean;
  /** Página anterior ao cursor (memoizada por quem chama). */
  loadOlderPage: (
    cursor: Pick<Message, 'id' | 'createdAt'>,
    startsAfter: number | undefined,
  ) => Promise<OlderPage>;
  /** Guarda para a busca o que o chat mostra (FR-SRC-004; memoizada). */
  remember: (shown: readonly Message[], hiddenIds: ReadonlySet<string>) => void;
};

/**
 * Mensagens do chat, sem as que apaguei para mim: a página mais recente em
 * tempo real, as páginas anteriores carregadas sob demanda (FR-HIS-001) e as
 * minhas ainda sem confirmação, "enviando" ou "falhou" (FR-DLV-001/003).
 * Comum ao 1:1 e ao grupo.
 */
export function useMessageTimeline({
  chatId,
  isLiveReady,
  liveMessages,
  hiddenIds,
  startsAfter: liveStartsAfter,
  pending,
  pageSize,
  canLoadOlder,
  loadOlderPage,
  remember,
}: TimelineInput) {
  const isConnected = useIsConnected();
  const [history, setHistory] =
    useState<MessageHistory<Message>>(INITIAL_HISTORY);
  // O início do histórico carregado; enquanto a página recarrega
  // (ex.: "Tentar de novo"), continua o último conhecido.
  const [historyStartsAfter, setHistoryStartsAfter] = useState<number>();
  const startsAfter = isLiveReady ? liveStartsAfter : historyStartsAfter;
  // Apagou a conversa (ou a janela do grupo mudou) com o chat aberto: as
  // páginas anteriores já carregadas são de antes e o histórico recomeça.
  if (historyStartsAfter !== startsAfter) {
    setHistoryStartsAfter(startsAfter);
    setHistory(INITIAL_HISTORY);
  }
  const isLoading = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    setHistory(current => absorbLive(current, liveMessages));
  }, [liveMessages]);

  const replaceOlder = useCallback(
    (message: Message) =>
      setHistory(current => replaceOlderMessage(current, message)),
    [],
  );
  useRecentOlderMessages({
    chatId,
    older: history.older,
    liveMessages,
    onUpdate: replaceOlder,
  });

  // Tudo o que foi carregado, inclusive o que apaguei para mim: decide o
  // cursor das anteriores, a conversa nova e a mais recente (botão "Novas
  // mensagens"). Sem nada de antes do início, nem de uma página pedida antes.
  const loaded = useMemo(
    () =>
      mergeMessages(afterClearedAt(history.older, startsAfter), liveMessages),
    [history.older, liveMessages, startsAfter],
  );
  // Sem as que apaguei para mim (FR-MSG-004): some do chat e da busca nas carregadas.
  const shown = useMemo(
    () => withoutHiddenMessages(loaded, hiddenIds),
    [loaded, hiddenIds],
  );
  const messages = useMemo(() => withPending(shown, pending), [shown, pending]);
  // Esconder a mais recente não conta como mensagem nova.
  const newest = useMemo(() => {
    const all = withPending(loaded, pending);
    return all[all.length - 1];
  }, [loaded, pending]);

  useForgetDeletedImages(chatId, loaded);

  // As pendentes ficam de fora da busca: entram quando o servidor as confirma.
  useEffect(() => {
    remember(shown, hiddenIds);
  }, [remember, shown, hiddenIds]);
  const pagedEdge = historyEdgeStatus(history, liveMessages.length, pageSize);
  const edge = canLoadOlder ? pagedEdge : 'start';
  const canLoad = edge === 'more' || edge === 'error';
  // O cursor vem do carregado: com todas as visíveis escondidas, ainda dá para ir às anteriores.
  const oldest = loaded[0] ?? messages[0];
  const chatState = hiddenAwareChatState({
    visibleCount: messages.length,
    loadedCount: loaded.length,
    edge,
  });
  // Escondidas todas as carregadas e ainda há anteriores: busca a próxima página.
  const needsOlder = isLiveReady && chatState.needsOlder;

  const loadOlder = useCallback(async () => {
    if (!canLoad || oldest === undefined || isLoading.current) {
      return;
    }
    setHistory(current => startLoading(current, liveMessages));
    // Sem conexão o `get()` só desistiria pelo tempo limite: falha na hora.
    if (!isConnected) {
      setHistory(pageFailed);
      return;
    }
    isLoading.current = true;
    try {
      const page = await loadOlderPage(oldest, startsAfter);
      if (isMounted.current) {
        setHistory(current => pageLoaded(current, page));
      }
    } catch (error) {
      // A HistoryEdge mostra o erro com "tocar para tentar de novo". Só o
      // tempo limite é esperado (sem internet); o resto pode ser regressão.
      if (!(error instanceof TimeoutError)) {
        console.error(error);
      }
      if (isMounted.current) {
        setHistory(pageFailed);
      }
    } finally {
      isLoading.current = false;
    }
  }, [canLoad, oldest, liveMessages, isConnected, loadOlderPage, startsAfter]);

  useEffect(() => {
    if (needsOlder) {
      loadOlder();
    }
  }, [needsOlder, loadOlder]);

  return {
    messages,
    newest,
    isEmpty: chatState.isEmpty,
    edge,
    loadOlder,
  };
}
