import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { copyToClipboard } from '../lib/clipboard';
import { confirmDestructive } from '../lib/confirm';
import { OFFLINE_MESSAGE } from '../lib/errors';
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
import { hideMessageForMe } from '../modules/chat/hidden-messages.service';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

export type MenuTarget = MenuMessage & { id: string };

const ICONS = {
  copy: 'copy-outline',
  delete: 'trash-outline',
} as const satisfies Record<MessageMenuOption, ActionSheetItem['icon']>;

/**
 * Menu da mensagem enviada (screens.md §24.1): `open` ao segurar o balão,
 * `run` para as ações do leitor de tela e as props do `ActionSheet`.
 * `summaryLastMessageId`: a última do meu resumo, para a marca do W16
 * (`null` sem resumo; `undefined` enquanto não foi lido: sem "Apagar").
 */
export function useMessageMenu(
  partnerUid: string,
  summaryLastMessageId: string | null | undefined,
) {
  const canDelete = summaryLastMessageId !== undefined;
  const { uid } = useCurrentUser();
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
          hideMessageForMe({
            uid,
            partnerUid,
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
    [uid, partnerUid, summaryLastMessageId, showSnackbar],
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

  const run = useCallback(
    (message: MenuTarget, option: MessageMenuOption) => {
      if (option === 'copy') {
        copy(message);
      } else if (canDelete) {
        confirmHide(message);
      }
    },
    [copy, confirmHide, canDelete],
  );

  const open = useCallback(
    (message: MenuTarget) => {
      if (messageMenuOptions(message, { canDelete }).length === 0) {
        return;
      }
      setTarget(message);
      setIsOpen(true);
    },
    [canDelete],
  );

  const items: ActionSheetItem[] =
    target === null
      ? []
      : messageMenuOptions(target, { canDelete }).map(option => ({
          label: MESSAGE_MENU_LABELS[option],
          icon: ICONS[option],
          isDestructive: option === 'delete',
          onPress: () => run(target, option),
        }));

  return {
    canDelete,
    open,
    run,
    sheet: {
      isVisible: isOpen,
      items,
      onClose: () => setIsOpen(false),
    },
  };
}
