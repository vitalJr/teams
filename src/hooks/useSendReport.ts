import { useCallback, useState } from 'react';
import {
  alreadyReportedMessage,
  reportSentMessage,
  type ReportReason,
  type ReportTarget,
} from '../lib/reports';
import { sendReportWithChecks } from '../modules/social/report-flow';
import { useCurrentUser } from './useAuth';
import { isInBlockedList, useBlockedUsers } from './useBlockedUsers';
import { useIsConnected } from './useConnection';
import { useContacts } from './useContacts';
import { useSnackbar } from './useSnackbar';

/**
 * "Denunciar e bloquear" (FR-SOC-015, W48). Recusas ficam no `InlineMessage`
 * da tela (formulário, design social §4); no sucesso, o Snackbar e `true`
 * para a tela fechar. `isAuthorBlocked`: o autor já está bloqueado, a tela
 * tira o aviso e o botão vira "Denunciar".
 */
export function useSendReport(target: ReportTarget) {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const blockedUsers = useBlockedUsers();
  const contacts = useContacts();
  const isAuthorBlocked = isInBlockedList(blockedUsers, target.authorUid);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const contact =
    contacts.status === 'ready'
      ? contacts.data.find(item => item.id === target.authorUid)
      : undefined;

  const send = useCallback(
    async (
      reason: ReportReason,
      { isAboveTabBar = false }: { isAboveTabBar?: boolean } = {},
    ): Promise<boolean> => {
      setIsSending(true);
      setErrorMessage(null);
      const result = await sendReportWithChecks({
        isConnected,
        reporterUid: uid,
        target,
        reason,
        // Cópia da lista de bloqueados (W9): a do contato, senão o nome mostrado.
        blockCopy: {
          id: target.authorUid,
          name: contact?.name || target.authorName,
          email: contact?.email ?? '',
        },
        isAuthorBlocked,
      });
      setIsSending(false);
      if (result.status === 'failed') {
        setErrorMessage(result.message);
        return false;
      }
      const message =
        result.status === 'sent'
          ? reportSentMessage(target.authorName, result.didBlock)
          : alreadyReportedMessage(target.authorName, result.didBlock);
      showSnackbar({
        message,
        isAboveTabBar,
      });
      return true;
    },
    [isConnected, uid, target, contact, isAuthorBlocked, showSnackbar],
  );

  return { send, isSending, errorMessage, isAuthorBlocked };
}
