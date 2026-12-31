import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { writeIfConnected } from '../lib/connected-write';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { createPendingArchive } from '../lib/pending-archive';
import {
  PIN_FAILED_MESSAGE,
  PIN_LIMIT_MESSAGE,
  PINNED_ANNOUNCEMENT,
  UNPIN_FAILED_MESSAGE,
  UNPINNED_ANNOUNCEMENT,
  pinDecision,
  visiblePinnedIds,
  withShownPins,
  type PendingPin,
  type PinState,
} from '../lib/pin';
import { subscribeChatPinStates } from '../modules/chat/chat.service';
import { pinChat, unpinChat } from '../modules/chat/pin.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { ARCHIVE_TIMEOUT_MS, usePendingArchive } from './useConversationArchive';
import { useSnackbar } from './useSnackbar';
import { useSubscription, type Subscribe } from './useSubscription';

const pendingPin = createPendingArchive<PendingPin>();

/** `pinnedAt` mostrado (o anterior) das conversas com fixar/desafixar em andamento. */
export function usePendingPin(): ReadonlyMap<string, PendingPin> {
  return useSyncExternalStore(pendingPin.subscribe, pendingPin.getSnapshot);
}

/** A conversa no toque: o id e o `pinnedAt` mostrado. */
type PinTarget = { id: string; pinnedAt?: number };

/**
 * Fixar e desafixar (W51, FR-PIN-001). Exige conexão no toque (S-MSG-3); a
 * lista só muda quando o servidor confirma. Sem confirmação na tela: só o
 * leitor de tela anuncia (BR-PIN-007, Q-UI6-3 = A).
 */
export function useConversationPin() {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const togglePin = useCallback(
    /** `isPinnedNow`: o estado mostrado; `visiblePinnedCount`: as fixadas no topo. */
    async (
      conversation: PinTarget,
      isPinnedNow: boolean,
      visiblePinnedCount: number,
    ) => {
      if (pendingPin.getSnapshot().has(conversation.id)) {
        return;
      }
      const decision = pinDecision(isPinnedNow, visiblePinnedCount);
      if (decision === 'limit') {
        showSnackbar({
          message: PIN_LIMIT_MESSAGE,
          icon: 'information-circle-outline',
        });
        return;
      }
      const failure =
        decision === 'pin' ? PIN_FAILED_MESSAGE : UNPIN_FAILED_MESSAGE;
      const showFailure = () => showSnackbar({ message: failure });
      let didTimeOut = false;
      const result = await writeIfConnected({
        isConnected: isConnectedNow.current,
        timeoutMs: ARCHIVE_TIMEOUT_MS,
        write: () => {
          // Antes da gravação: o SDK já muda o resumo no aparelho ao gravar.
          pendingPin.start(conversation.id, {
            pinnedAt: isPinnedNow ? conversation.pinnedAt : undefined,
          });
          return decision === 'pin'
            ? pinChat(uid, conversation.id)
            : unpinChat(uid, conversation.id);
        },
        onSettled: isSaved => {
          pendingPin.finish(conversation.id);
          if (!isSaved && didTimeOut) {
            showFailure();
          }
        },
      });
      if (result === 'saved') {
        AccessibilityInfo.announceForAccessibility(
          decision === 'pin' ? PINNED_ANNOUNCEMENT : UNPINNED_ANNOUNCEMENT,
        );
      } else if (result === 'failed') {
        showFailure();
      } else {
        didTimeOut = result === 'timeout';
        showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
      }
    },
    [uid, showSnackbar],
  );

  return { togglePin };
}

/**
 * Fixar pelo "Mais opções" do chat (FR-PIN-001). Só com os resumos carregados
 * (conta as fixadas) e com o desta conversa; nunca numa arquivada (Q-PIN-2 = A).
 */
export function useChatPin(chatId: string): {
  isPinned: boolean;
  onTogglePin?: () => void;
} {
  const { uid } = useCurrentUser();
  const states = useSubscription(
    useCallback<Subscribe<PinState[]>>(
      (onData, onError) => subscribeChatPinStates(uid, onData, onError),
      [uid],
    ),
  );
  const pending = usePendingPin();
  const pendingArchive = usePendingArchive();
  const { togglePin } = useConversationPin();
  const shown =
    states.status === 'ready'
      ? withShownPins(states.data, pending, pendingArchive)
      : [];
  const pinnedIds = visiblePinnedIds(shown);
  const current = shown.find(state => state.id === chatId);
  const isPinned = pinnedIds.includes(chatId);
  const pinnedCount = pinnedIds.length;
  const pinnedAt = current?.pinnedAt;
  const onTogglePin = useCallback(
    () => togglePin({ id: chatId, pinnedAt }, isPinned, pinnedCount),
    [togglePin, chatId, pinnedAt, isPinned, pinnedCount],
  );
  return {
    isPinned,
    onTogglePin:
      current === undefined || current.archivedAt !== undefined
        ? undefined
        : onTogglePin,
  };
}
