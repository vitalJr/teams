import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { isGroupChatId } from '../lib/keys';
import {
  draftMentionsFrom,
  sameMentions,
  type DraftMention,
  type MessageMentions,
} from '../lib/mentions';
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
  replace: (text: string, mentions?: DraftMention[]) => void;
  /** O texto e as menções de agora (lidos antes de `take`). */
  snapshot: () => DraftSnapshot;
};

type DraftSnapshot = { text: string; mentions: DraftMention[] };

/** A mensagem em edição, com as menções que ela tinha ao abrir a edição. */
type EditingState = EditTarget & { originalMentions: DraftMention[] };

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
  mentionsFor,
}: {
  chatId: string;
  recipients: readonly string[];
  summaryLastMessageId: string | null | undefined;
  isReadOnly: boolean;
  draft: DraftControls;
  /** As mensagens do chat, para saber se a editada foi apagada. */
  messages: readonly { id: string; deletedAt?: number }[];
  /**
   * Só grupo: o mapa de menções de um rascunho (padrão: o do campo agora),
   * recalculado (BR-MEN-008); lido antes de o campo ser esvaziado.
   */
  mentionsFor?: (snapshot?: DraftSnapshot) => MessageMentions | null;
}) {
  const { uid } = useCurrentUser();
  const showSnackbar = useSnackbar();
  const serverNow = useServerNow();
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);
  const [target, setTarget] = useState<EditingState | null>(null);
  const targetNow = useRef<EditingState | null>(null);
  // O rascunho que estava no campo volta ao sair da edição, com as menções.
  const savedDraft = useRef<DraftSnapshot>({ text: '', mentions: [] });
  const { take, replace, snapshot } = draft;

  /** Mesmo texto, menções diferentes também é mudança (BR-MEN-008). */
  const mentionsChanged = useCallback(
    (editing: EditingState, current: DraftSnapshot) =>
      mentionsFor !== undefined &&
      !sameMentions(
        mentionsFor(current),
        mentionsFor({
          text: editing.originalText,
          mentions: editing.originalMentions,
        }),
      ),
    [mentionsFor],
  );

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

  const setEditing = useCallback((next: EditingState | null) => {
    targetNow.current = next;
    setTarget(next);
  }, []);

  const finish = useCallback(() => {
    if (targetNow.current === null) {
      return;
    }
    setEditing(null);
    replace(savedDraft.current.text, savedDraft.current.mentions);
  }, [replace, setEditing]);

  const start = useCallback(
    (message: {
      id: string;
      text: string;
      createdAt: number;
      mentions?: MessageMentions;
    }) => {
      if (targetNow.current === null) {
        savedDraft.current = snapshot();
        take();
      }
      // As menções da mensagem voltam ligadas no campo (FR-MEN-004).
      const originalMentions = draftMentionsFrom(message.text, message.mentions);
      replace(message.text, originalMentions);
      setEditing({
        messageId: message.id,
        originalText: message.text,
        createdAt: message.createdAt,
        originalMentions,
      });
    },
    [take, replace, snapshot, setEditing],
  );

  const save = useCallback(async () => {
    const editing = targetNow.current;
    if (editing === null) {
      return;
    }
    const current = snapshot();
    const mentions = mentionsFor?.(current);
    const typed = take();
    const decision = decideEditSave({
      typed,
      target: editing,
      serverNow: serverNow(),
      isConnected: isConnectedNow.current,
      mentionsChanged: mentionsChanged(editing, current),
    });
    if (decision.kind === 'unchanged' || decision.kind === 'offline') {
      replace(typed, current.mentions);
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
          mentions,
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
    snapshot,
    mentionsChanged,
    finish,
    serverNow,
    showOffline,
    showExpired,
    showSnackbar,
    uid,
    chatId,
    summaryLastMessageId,
    recipients,
    mentionsFor,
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
        : {
            originalText: target.originalText,
            onCancel: finish,
            onSave: save,
            // Lido a cada renderização: o rascunho muda o estado da tela.
            hasOtherChanges: mentionsChanged(target, snapshot()),
          },
    start,
  };
}
