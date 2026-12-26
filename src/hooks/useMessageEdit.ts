import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { isGroupChatId } from '../lib/keys';
import {
  decideEditSave,
  EDIT_EXPIRED_MESSAGE,
  editRefusalMessage,
  type EditTarget,
} from '../lib/message-edit';
import {
  saveEditIfConnected,
  writeMessageEdit,
} from '../modules/chat/edit-message';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** O que o hook usa do rascunho do composer (`useComposerDraft`). */
type DraftControls = {
  take: () => string;
  replace: (text: string) => void;
};

/**
 * Modo de edição do composer (STEP-MSG-02, screens.md §24.2 e §27).
 * `recipients`: os outros participantes ativos, para a prévia (W14).
 * `summaryLastMessageId`: a última do meu resumo; só ela reescreve as prévias.
 * Se a conversa fica somente leitura durante a edição, ou a mensagem é
 * apagada para todos, ela termina sem gravar (D51, screens.md §30.2).
 */
export function useMessageEdit({
  chatId,
  recipients,
  summaryLastMessageId,
  isReadOnly,
  draft,
  messages,
}: {
  chatId: string;
  recipients: readonly string[];
  summaryLastMessageId: string | null | undefined;
  isReadOnly: boolean;
  draft: DraftControls;
  /** As mensagens do chat, para saber se a editada foi apagada. */
  messages: readonly { id: string; deletedAt?: number }[];
}) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const serverNow = useServerNow();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);
  const [target, setTarget] = useState<EditTarget | null>(null);
  const targetNow = useRef<EditTarget | null>(null);
  // O rascunho que estava no campo volta ao sair da edição.
  const savedDraft = useRef('');
  const { take, replace } = draft;

  const showExpired = useCallback(
    () =>
      showSnackbar({ message: EDIT_EXPIRED_MESSAGE, icon: 'time-outline' }),
    [showSnackbar],
  );
  const showOffline = useCallback(
    () =>
      showSnackbar({ message: OFFLINE_MESSAGE, icon: 'cloud-offline-outline' }),
    [showSnackbar],
  );

  const setEditing = useCallback((next: EditTarget | null) => {
    targetNow.current = next;
    setTarget(next);
  }, []);

  const finish = useCallback(() => {
    if (targetNow.current === null) {
      return;
    }
    setEditing(null);
    replace(savedDraft.current);
  }, [replace, setEditing]);

  const start = useCallback(
    (message: { id: string; text: string; createdAt: number }) => {
      if (targetNow.current === null) {
        savedDraft.current = take();
      }
      replace(message.text);
      setEditing({
        messageId: message.id,
        originalText: message.text,
        createdAt: message.createdAt,
      });
    },
    [take, replace, setEditing],
  );

  const save = useCallback(async () => {
    const editing = targetNow.current;
    if (editing === null) {
      return;
    }
    const typed = take();
    const decision = decideEditSave({
      typed,
      target: editing,
      serverNow: serverNow(),
      isConnected: isConnectedNow.current,
    });
    if (decision.kind === 'unchanged' || decision.kind === 'offline') {
      replace(typed);
      if (decision.kind === 'offline') {
        showOffline();
      }
      return;
    }
    // Sai da edição na hora: o balão já mostra o texto novo (cache do SDK).
    finish();
    if (decision.kind === 'expired') {
      showExpired();
      return;
    }
    // Recusa: o SDK volta ao texto original; o aviso diz o porquê (prazo ou não).
    const showRefusal = () =>
      showSnackbar({
        message: editRefusalMessage({
          createdAt: editing.createdAt,
          serverNow: serverNow(),
          isGroup: isGroupChatId(chatId),
        }),
      });
    const result = await saveEditIfConnected({
      isConnected: true,
      onLateFailure: showRefusal,
      save: () =>
        writeMessageEdit({
          uid,
          chatId,
          messageId: editing.messageId,
          text: decision.text,
          isLast: summaryLastMessageId === editing.messageId,
          recipients,
        }),
    });
    if (result === 'timeout') {
      showOffline();
    } else if (result === 'failed') {
      showRefusal();
    }
  }, [
    take,
    replace,
    finish,
    serverNow,
    showOffline,
    showExpired,
    showSnackbar,
    uid,
    chatId,
    summaryLastMessageId,
    recipients,
  ]);

  const editingId = target?.messageId;
  const isTargetDeleted =
    editingId !== undefined &&
    messages.some(
      message => message.id === editingId && message.deletedAt !== undefined,
    );
  useEffect(() => {
    if (isReadOnly || isTargetDeleted) {
      finish();
    }
  }, [isReadOnly, isTargetDeleted, finish]);

  return {
    /** Props do modo de edição do composer; `undefined` fora da edição. */
    composerEditing:
      target === null
        ? undefined
        : { originalText: target.originalText, onCancel: finish, onSave: save },
    start,
  };
}
