import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  absorbLive,
  historyEdgeStatus,
  INITIAL_HISTORY,
  mergeMessages,
  pageFailed,
  pageLoaded,
  startLoading,
  withPending,
  type MessageHistory,
} from '../lib/message-history';
import { afterClearedAt } from '../lib/clear-conversation';
import {
  hiddenAwareChatState,
  withoutHiddenMessages,
} from '../lib/hidden-messages';
import { TimeoutError } from '../lib/timeout';
import type { Message } from '../modules/chat/chat.schema';
import {
  loadOlderMessages,
  MESSAGES_PAGE_SIZE,
  rememberShownMessages,
} from '../modules/chat/chat.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useMessages } from './useMessages';
import { usePendingMessages } from './useOutbox';

const NO_MESSAGES: Message[] = [];
const NO_HIDDEN_IDS: ReadonlySet<string> = new Set();

/**
 * Mensagens do chat, sem as que apaguei para mim: a página mais recente em
 * tempo real (`useMessages`) mais
 * as páginas anteriores carregadas sob demanda com `loadOlder` (FR-HIS-001),
 * mais as minhas ainda sem confirmação, "enviando" ou "falhou" (FR-DLV-001, FR-DLV-003).
 */
export function useChatMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const live = useMessages(partnerUid);
  const pending = usePendingMessages(partnerUid);
  const liveMessages =
    live.status === 'ready' ? live.data.messages : NO_MESSAGES;
  const hiddenIds =
    live.status === 'ready' ? live.data.hiddenIds : NO_HIDDEN_IDS;
  const [history, setHistory] =
    useState<MessageHistory<Message>>(INITIAL_HISTORY);
  // O `clearedAt` do histórico carregado; enquanto a página recarrega
  // (ex.: "Tentar de novo"), continua o último conhecido.
  const [historyClearedAt, setHistoryClearedAt] = useState<number>();
  const clearedAt =
    live.status === 'ready' ? live.data.clearedAt : historyClearedAt;
  // Apagou a conversa com o chat aberto: as páginas anteriores já carregadas
  // são de antes do `clearedAt` e o histórico recomeça (BR-MSG-005).
  if (historyClearedAt !== clearedAt) {
    setHistoryClearedAt(clearedAt);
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

  // Tudo o que foi carregado, inclusive o que apaguei para mim: decide o
  // cursor das anteriores, a conversa nova e a mais recente (botão "Novas mensagens").
  // Sem nada de antes do `clearedAt`, nem de uma página pedida antes de apagar.
  const loaded = useMemo(
    () => mergeMessages(afterClearedAt(history.older, clearedAt), liveMessages),
    [history.older, liveMessages, clearedAt],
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

  // Guarda para a busca de Conversas o que o chat mostra (FR-SRC-004). As
  // pendentes ficam de fora: entram quando o servidor as confirma.
  useEffect(() => {
    rememberShownMessages(uid, partnerUid, shown, hiddenIds);
  }, [uid, partnerUid, shown, hiddenIds]);
  const edge = historyEdgeStatus(
    history,
    liveMessages.length,
    MESSAGES_PAGE_SIZE,
  );
  const canLoad = edge === 'more' || edge === 'error';
  // O cursor vem do carregado: com todas as visíveis escondidas, ainda dá para ir às anteriores.
  const oldest = loaded[0] ?? messages[0];
  const chatState = hiddenAwareChatState({
    visibleCount: messages.length,
    loadedCount: loaded.length,
    edge,
  });
  // Escondidas todas as carregadas e ainda há anteriores: busca a próxima página.
  const needsOlder = live.status === 'ready' && chatState.needsOlder;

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
      const page = await loadOlderMessages(uid, partnerUid, oldest, clearedAt);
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
  }, [canLoad, oldest, liveMessages, isConnected, uid, partnerUid, clearedAt]);

  useEffect(() => {
    if (needsOlder) {
      loadOlder();
    }
  }, [needsOlder, loadOlder]);

  return {
    live,
    messages,
    newest,
    isEmpty: chatState.isEmpty,
    edge,
    loadOlder,
  };
}
