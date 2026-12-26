import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { copyToClipboard } from '../lib/clipboard';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
import {
  canEditMessage,
  EDIT_EXPIRED_MESSAGE,
  isWithinEditWindow,
  type EditableMessage,
} from '../lib/message-edit';
import {
  copyableText,
  MESSAGE_MENU_LABELS,
  messageMenuOptions,
  type MenuMessage,
  type MessageMenuOption,
} from '../lib/message-menu';
import {
  HIDE_MESSAGE_FAILED_MESSAGE,
  hideMessageIfConnected,
} from '../modules/chat/hide-message';
import { hideChatMessageForMe } from '../modules/chat/hidden-messages.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected, useServerNow } from './useConnection';
import { useSnackbar } from './useSnackbar';

export type MenuTarget = MenuMessage & EditableMessage & { id: string };

/** "Editar" (STEP-MSG-02): sem esta opção, o menu não tem o item. */
export type MenuEditOptions = {
  /** Conversa somente leitura: sem "Editar" (Q-MSG-11 = A). */
  isReadOnly: boolean;
  /** Entra no modo de edição com a mensagem escolhida. */
  onEdit: (message: MenuTarget) => void;
};

const ICONS = {
  copy: 'copy-outline',
  edit: 'create-outline',
  delete: 'trash-outline',
} as const satisfies Record<MessageMenuOption, ActionSheetItem['icon']>;

/**
 * Menu da mensagem enviada (screens.md §24.1): `open` ao segurar o balão,
 * `run` para as ações do leitor de tela e as props do `ActionSheet`.
 * `summaryLastMessageId`: a última do meu resumo, para a marca do W16
 * (`null` sem resumo; `undefined` enquanto não foi lido: sem "Apagar" nem
 * "Editar", que precisa saber se a mensagem é a última para a prévia).
 */
export function useMessageMenu(
  chatId: string,
  summaryLastMessageId: string | null | undefined,
  edit?: MenuEditOptions,
) {
  const canDelete = summaryLastMessageId !== undefined;
  const { uid } = useCurrentUser();
  const serverNow = useServerNow();
  const isReadOnly = edit?.isReadOnly ?? true;
  const onEdit = edit?.onEdit;
  // Calculado na hora (ao desenhar, abrir o menu e tocar), pelo relógio do servidor.
  const canEdit = useCallback(
    (message: MenuTarget) =>
      onEdit !== undefined &&
      canDelete &&
      canEditMessage(message, {
        myUid: uid,
        serverNow: serverNow(),
        isReadOnly,
      }),
    [onEdit, canDelete, uid, serverNow, isReadOnly],
  );
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque em "Apagar" no Alert.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);
  // A mensagem fica guardada enquanto a folha some (o fade usa os itens).
  const [target, setTarget] = useState<MenuTarget | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<MessageMenuOption[]>([]);

  const copy = useCallback(
    async (message: MenuTarget) => {
      const text = copyableText(message);
      if (text === null) {
        return;
      }
      // "Copiado." só quando o sistema confirma a cópia.
      const isCopied = await copyToClipboard(text).catch(() => false);
      if (isCopied) {
        showSnackbar({ message: 'Copiado.', icon: 'copy-outline' });
      }
    },
    [showSnackbar],
  );

  const hide = useCallback(
    async (message: MenuTarget) => {
      if (summaryLastMessageId === undefined) {
        return;
      }
      const showFailure = () =>
        showSnackbar({ message: HIDE_MESSAGE_FAILED_MESSAGE });
      const result = await hideMessageIfConnected({
        onLateFailure: showFailure,
        isConnected: isConnectedNow.current,
        hide: () =>
          hideChatMessageForMe({
            uid,
            chatId,
            messageId: message.id,
            summaryLastMessageId,
          }),
      });
      if (result === 'offline') {
        showSnackbar({
          message: OFFLINE_MESSAGE,
          icon: 'cloud-offline-outline',
        });
      } else if (result === 'failed') {
        showSnackbar({ message: HIDE_MESSAGE_FAILED_MESSAGE });
      }
    },
    [uid, chatId, summaryLastMessageId, showSnackbar],
  );

  // BR-DSG-004. No STEP-MSG-01 só cabe "para mim" (D41).
  const confirmHide = useCallback(
    (message: MenuTarget) =>
      confirmDestructive({
        title: 'Apagar mensagem?',
        message: 'Ela será apagada só para você.',
        confirmLabel: 'Apagar',
        onConfirm: () => {
          hide(message);
        },
      }),
    [hide],
  );

  // O prazo é conferido de novo no toque: pode ter vencido com o menu aberto (§27).
  const startEditing = useCallback(
    (message: MenuTarget) => {
      if (!isWithinEditWindow(message.createdAt, serverNow())) {
        showSnackbar({ message: EDIT_EXPIRED_MESSAGE, icon: 'time-outline' });
      } else if (canEdit(message)) {
        onEdit?.(message);
      }
    },
    [canEdit, onEdit, serverNow, showSnackbar],
  );

  const run = useCallback(
    (message: MenuTarget, option: MessageMenuOption) => {
      if (option === 'copy') {
        copy(message);
      } else if (option === 'edit') {
        startEditing(message);
      } else if (canDelete) {
        confirmHide(message);
      }
    },
    [copy, startEditing, confirmHide, canDelete],
  );

  const optionsFor = useCallback(
    (message: MenuTarget) =>
      messageMenuOptions(message, { canDelete, canEdit: canEdit(message) }),
    [canDelete, canEdit],
  );

  // Os itens são calculados ao abrir; o prazo que vence com o menu aberto é
  // conferido no toque (§27).
  const open = useCallback(
    (message: MenuTarget) => {
      const options = optionsFor(message);
      if (options.length === 0) {
        return;
      }
      setTarget(message);
      setItems(options);
      setIsOpen(true);
    },
    [optionsFor],
  );

  const sheetItems: ActionSheetItem[] =
    target === null
      ? []
      : items.map(option => ({
          label: MESSAGE_MENU_LABELS[option],
          icon: ICONS[option],
          isDestructive: option === 'delete',
          onPress: () => run(target, option),
        }));

  return {
    canDelete,
    canEdit,
    open,
    run,
    sheet: {
      isVisible: isOpen,
      items: sheetItems,
      onClose: () => setIsOpen(false),
    },
  };
}
