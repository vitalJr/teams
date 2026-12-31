import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { writeIfConnected } from '../lib/connected-write';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { isMuted } from '../lib/mute';
// O mesmo estado mostrado por conversa do arquivar (um booleano por chatId).
import { createPendingArchive } from '../lib/pending-archive';
import { muteChat, unmuteChat } from '../modules/chat/mute.service';
import { ARCHIVE_TIMEOUT_MS } from './useConversationArchive';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

const pendingMute = createPendingArchive();

/** Estado mostrado (o anterior) das conversas com silenciar/reativar em andamento. */
export function usePendingMute(): ReadonlyMap<string, boolean> {
  return useSyncExternalStore(pendingMute.subscribe, pendingMute.getSnapshot);
}

/** Silenciada como mostrada na tela: o estado anterior até o servidor confirmar. */
export function useShownMuted(chatId: string, mutedAt?: number): boolean {
  return usePendingMute().get(chatId) ?? isMuted({ mutedAt });
}

const MESSAGES = {
  mute: {
    saved: 'Conversa silenciada.',
    failed: 'Não foi possível silenciar a conversa. Tente de novo.',
  },
  unmute: {
    saved: 'Avisos reativados.',
    failed: 'Não foi possível reativar os avisos. Tente de novo.',
  },
} as const;

/**
 * Silenciar e reativar avisos (W50, FR-MUT-001). Exige conexão no toque
 * (S-MSG-3); a linha e o título só mudam quando o servidor confirma. A
 * confirmação não tem "Desfazer": o mesmo menu desfaz (Q-UI6-2 = A).
 */
export function useConversationMute() {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const toggleMute = useCallback(
    /** `chatId`: 1:1 ou grupo; `wasMuted`: o estado mostrado no toque. */
    async (chatId: string, wasMuted: boolean) => {
      if (pendingMute.getSnapshot().has(chatId)) {
        return;
      }
      const messages = wasMuted ? MESSAGES.unmute : MESSAGES.mute;
      const showFailure = () => showSnackbar({ message: messages.failed });
      let didTimeOut = false;
      const result = await writeIfConnected({
        isConnected: isConnectedNow.current,
        timeoutMs: ARCHIVE_TIMEOUT_MS,
        write: () => {
          // Antes da gravação: o SDK já muda o resumo no aparelho ao gravar.
          pendingMute.start(chatId, wasMuted);
          return wasMuted
            ? unmuteChat(uid, chatId)
            : muteChat(uid, chatId);
        },
        onSettled: isSaved => {
          pendingMute.finish(chatId);
          if (!isSaved && didTimeOut) {
            showFailure();
          }
        },
      });
      if (result === 'saved') {
        showSnackbar({ message: messages.saved });
      } else if (result === 'failed') {
        showFailure();
      } else {
        didTimeOut = result === 'timeout';
        showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' });
      }
    },
    [uid, showSnackbar],
  );

  return { toggleMute };
}

/**
 * Silenciar pelo "Mais opções" do chat (FR-MUT-001). `summary`: o meu resumo
 * (`undefined` carregando, `null` sem resumo); sem ele não há item (S-MSG-10).
 */
export function useChatMute(
  chatId: string,
  summary: { mutedAt?: number } | null | undefined,
): { isMuted: boolean; onToggleMute?: () => void } {
  const { toggleMute } = useConversationMute();
  const isMutedShown = useShownMuted(chatId, summary?.mutedAt);
  const onToggleMute = useCallback(
    () => toggleMute(chatId, isMutedShown),
    [toggleMute, chatId, isMutedShown],
  );
  return {
    isMuted: isMutedShown,
    onToggleMute:
      summary === null || summary === undefined ? undefined : onToggleMute,
  };
}
