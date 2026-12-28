import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createExportCancellation,
  EXPORT_FAILED_MESSAGE,
  type ExportCancellation,
} from '../lib/data-export';
import { exportMyData } from '../modules/export/export-my-data';
import { useCurrentUser } from './useAuth';
import { useIsConnected } from './useConnection';
import { useSnackbar } from './useSnackbar';

/** `error`: a última tentativa falhou (o Snackbar já avisou); o botão volta ao normal. */
export type ExportStatus = 'idle' | 'generating' | 'error';

/**
 * "Baixar meus dados" na tela informativa da exclusão (STEP-DEL-03, screens.md
 * §16.3). Sem conexão no toque ou com qualquer falha: Snackbar
 * "Não foi possível gerar o arquivo. Tente novamente.". Sair da tela (ou
 * `cancel`) cancela a geração em silêncio.
 */
export function useExportMyData() {
  const { uid } = useCurrentUser();
  const isConnected = useIsConnected();
  const showSnackbar = useSnackbar();
  const [status, setStatus] = useState<ExportStatus>('idle');
  const running = useRef<ExportCancellation | null>(null);

  useEffect(() => () => running.current?.cancel(), []);

  const fail = useCallback(() => {
    setStatus('error');
    showSnackbar({
      message: EXPORT_FAILED_MESSAGE,
      icon: 'alert-circle-outline',
    });
  }, [showSnackbar]);

  const start = useCallback(() => {
    if (running.current !== null) {
      return;
    }
    if (!isConnected) {
      fail();
      return;
    }
    const cancellation = createExportCancellation();
    running.current = cancellation;
    setStatus('generating');
    exportMyData(uid, cancellation).then(
      () => {
        if (!cancellation.isCancelled()) {
          running.current = null;
          setStatus('idle');
        }
      },
      () => {
        // Cancelada: a tela já saiu ou voltou ao normal; nada a avisar.
        if (!cancellation.isCancelled()) {
          running.current = null;
          fail();
        }
      },
    );
  }, [fail, isConnected, uid]);

  const cancel = useCallback(() => {
    running.current?.cancel();
    running.current = null;
    setStatus('idle');
  }, []);

  return { status, isGenerating: status === 'generating', start, cancel };
}
