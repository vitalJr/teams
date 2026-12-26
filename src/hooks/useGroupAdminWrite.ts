import { useCallback, useEffect, useRef, useState } from 'react';
import {
  runAdminAction,
  type AdminActionOutcome,
  type LateOutcomeHandler,
} from '../lib/group-admin';
import type { AdminWriteResult } from '../modules/groups/group-admin.service';
import { useIsConnected } from './useConnection';

/** Tempo máximo de uma ação de administrador (screens.md §29.3). */
export const ADMIN_ACTION_TIMEOUT_MS = 10000;

/**
 * Roda uma ação de administrador (W21, W22, W24, W25) exigindo conexão no
 * toque, com 10 s de limite, e devolve o resultado já classificado. Passados
 * os 10 s a gravação continua na fila: devolve `timeout` e, quando ela de fato
 * termina, `onLateOutcome` recebe o resultado real (BR-GRP-018: a tela nunca
 * diz que falhou algo que ainda pode valer).
 */
export function useGroupAdminWrite() {
  const isConnected = useIsConnected();
  const isConnectedNow = useRef(isConnected);
  useEffect(() => {
    isConnectedNow.current = isConnected;
  }, [isConnected]);

  return useCallback(
    (
      action: () => Promise<AdminWriteResult>,
      onLateOutcome?: LateOutcomeHandler,
    ): Promise<AdminActionOutcome> =>
      runAdminAction({
        isConnected: isConnectedNow.current,
        action,
        timeoutMs: ADMIN_ACTION_TIMEOUT_MS,
        onLateOutcome,
      }),
    [],
  );
}

/**
 * A mesma ação, para telas com botão de envio (Renomear, Adicionar): marca
 * `isRunning` e ignora um segundo toque enquanto grava (`null`). O resultado
 * tardio diz se a tela ainda está aberta (`isOpen`), para não navegar depois.
 */
export function useGroupAdminForm() {
  const runAdminWrite = useGroupAdminWrite();
  const isRunningNow = useRef(false);
  const isMounted = useRef(true);
  const [isRunning, setIsRunning] = useState(false);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (
      action: () => Promise<AdminWriteResult>,
      onLateOutcome?: (outcome: AdminActionOutcome, isOpen: boolean) => void,
    ): Promise<AdminActionOutcome | null> => {
      if (isRunningNow.current) {
        return null;
      }
      isRunningNow.current = true;
      setIsRunning(true);
      const outcome = await runAdminWrite(action, lateOutcome =>
        onLateOutcome?.(lateOutcome, isMounted.current),
      );
      isRunningNow.current = false;
      if (!isMounted.current) {
        return null;
      }
      setIsRunning(false);
      return outcome;
    },
    [runAdminWrite],
  );

  return { run, isRunning };
}
