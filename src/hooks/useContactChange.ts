import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFLINE_MESSAGE } from '../lib/errors';
import { changeFailureMessage } from '../lib/pending-change';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/**
 * Executa uma mudança de contato (remover, bloquear, desbloquear) já
 * confirmada, com o retorno no Snackbar. Sem conexão na hora da confirmação,
 * avisa e não grava nada: o SDK aplicaria a mudança no aparelho e a enviaria
 * depois (§9 "Sem internet"). `isPending(id)` diz se a mudança daquele item
 * está em andamento; os outros itens continuam livres.
 */
export function useContactChange() {
  const showSnackbar = useSnackbar();
  const isConnected = useIsConnected();
  // O estado na hora do toque na confirmação, não o de quando o Alert abriu.
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const setPending = useCallback((id: string, isPendingNow: boolean) => {
    setPendingIds(current => {
      const next = new Set(current);
      if (isPendingNow) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const run = useCallback(
    async (id: string, successMessage: string, change: () => Promise<void>) => {
      if (!isConnectedNow.current) {
        showSnackbar({ message: OFFLINE_MESSAGE });
        return;
      }
      setPending(id, true);
      try {
        await change();
        showSnackbar({ message: successMessage });
      } catch (error) {
        showSnackbar({ message: changeFailureMessage(successMessage, error) });
      } finally {
        if (isMounted.current) {
          setPending(id, false);
        }
      }
    },
    [showSnackbar, setPending],
  );

  const isPending = useCallback(
    (id: string) => pendingIds.has(id),
    [pendingIds],
  );

  return { run, isPending };
}
