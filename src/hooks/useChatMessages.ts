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

const NO_MESSAGES: readonly Message[] = [];

/**
 * Mensagens do chat: a página mais recente em tempo real (`useMessages`) mais
 * as páginas anteriores carregadas sob demanda com `loadOlder` (FR-HIS-001),
 * mais as minhas ainda sem confirmação, "enviando" ou "falhou" (FR-DLV-001, FR-DLV-003).
 */
export function useChatMessages(partnerUid: string) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const live = useMessages(partnerUid);
  const pending = usePendingMessages(partnerUid);
  const liveMessages = live.status === 'ready' ? live.data : NO_MESSAGES;
  const [history, setHistory] =
    useState<MessageHistory<Message>>(INITIAL_HISTORY);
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

  const shown = useMemo(
    () => mergeMessages(history.older, liveMessages),
    [history.older, liveMessages],
  );
  const messages = useMemo(() => withPending(shown, pending), [shown, pending]);

  // Guarda para a busca de Conversas o que o chat mostra (FR-SRC-004). As
  // pendentes ficam de fora: entram quando o servidor as confirma.
  useEffect(() => {
    rememberShownMessages(uid, partnerUid, shown);
  }, [uid, partnerUid, shown]);
  const edge = historyEdgeStatus(
    history,
    liveMessages.length,
    MESSAGES_PAGE_SIZE,
  );
  const canLoad = edge === 'more' || edge === 'error';
  const oldest = messages[0];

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
      const page = await loadOlderMessages(uid, partnerUid, oldest);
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
  }, [canLoad, oldest, liveMessages, isConnected, uid, partnerUid]);

  return { live, messages, edge, loadOlder };
}
