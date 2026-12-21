import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { isArchived } from '../lib/archive';
import { writeIfConnected } from '../lib/connected-write';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { createPendingArchive } from '../lib/pending-archive';
import {
  archiveConversation,
  unarchiveConversation,
} from '../modules/chat/archive.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** Espera máxima pela confirmação do servidor (mesmo limite das outras ações). */
export const ARCHIVE_TIMEOUT_MS = 10000;

const pendingArchive = createPendingArchive();

/** Estado mostrado das conversas com gravação em andamento (o anterior). */
export function usePendingArchive(): ReadonlyMap<string, boolean> {
  return useSyncExternalStore(
    pendingArchive.subscribe,
    pendingArchive.getSnapshot,
  );
}

type ArchivableConversation = {
  id: string;
  peerUid: string;
  updatedAt: number;
  archivedAt?: number;
};

const FAILURE_MESSAGES = {
  archive: 'Não foi possível arquivar a conversa. Tente de novo.',
  unarchive: 'Não foi possível desarquivar a conversa. Tente de novo.',
} as const;

/**
 * Arquivar e desarquivar (W18, FR-MSG-005). Exige conexão no toque (S-MSG-3);
 * a lista só muda quando o servidor confirma. Arquivar mostra "Conversa
 * arquivada." com "Desfazer" (BR-MSG-012).
 */
export function useConversationArchive() {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque (inclusive no "Desfazer" do Snackbar).
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const change = useCallback(
    async (
      conversation: ArchivableConversation,
      action: 'archive' | 'unarchive',
      onSaved?: () => void,
    ) => {
      if (pendingArchive.getSnapshot().has(conversation.id)) {
        return;
      }
      const showFailure = () =>
        showSnackbar({ message: FAILURE_MESSAGES[action] });
      let didTimeOut = false;
      const result = await writeIfConnected({
        isConnected: isConnectedNow.current,
        timeoutMs: ARCHIVE_TIMEOUT_MS,
        write: () => {
          // Antes da gravação: o SDK já muda a lista no aparelho ao gravar.
          pendingArchive.start(conversation.id, isArchived(conversation));
          return action === 'archive'
            ? archiveConversation(uid, conversation.peerUid)
            : unarchiveConversation(uid, conversation.peerUid);
        },
        onSettled: isSaved => {
          pendingArchive.finish(conversation.id);
          if (!isSaved && didTimeOut) {
            showFailure();
          }
        },
      });
      if (result === 'saved') {
        onSaved?.();
      } else if (result === 'failed') {
        showFailure();
      } else {
        didTimeOut = result === 'timeout';
        showSnackbar({
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      }
    },
    [uid, showSnackbar],
  );

  const archive = useCallback(
    (conversation: ArchivableConversation) =>
      change(conversation, 'archive', () =>
        showSnackbar({
          message: 'Conversa arquivada.',
          action: {
            label: 'Desfazer',
            // O resumo já mudou: desarquivar parte do estado arquivado.
            onPress: () =>
              change(
                { ...conversation, archivedAt: conversation.updatedAt },
                'unarchive',
              ),
          },
        }),
      ),
    [change, showSnackbar],
  );

  const unarchive = useCallback(
    (conversation: ArchivableConversation) =>
      change(conversation, 'unarchive', () =>
        showSnackbar({ message: 'Conversa desarquivada.' }),
      ),
    [change, showSnackbar],
  );

  return { archive, unarchive };
}
