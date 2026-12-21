import { TimeoutError, withTimeout } from '../../lib/timeout';

/**
 * `timeout`: a conexão caiu depois da checagem. O RTDB mantém a gravação na
 * fila (não há como cancelá-la) e a aplica quando a conexão volta; a tela já
 * mostra esse estado do SDK. Se depois ela for negada, `onLateFailure` avisa
 * (o SDK desfaz e a mensagem volta).
 */
export type HideMessageResult = 'offline' | 'hidden' | 'failed' | 'timeout';

/** Espera máxima pela confirmação do servidor. */
export const HIDE_MESSAGE_TIMEOUT_MS = 10000;

export const HIDE_MESSAGE_FAILED_MESSAGE =
  'Não foi possível apagar a mensagem. Tente de novo.';

/**
 * "Apagar para mim" já confirmado (FR-MSG-004). Sem conexão no toque, nada é
 * gravado (S-MSG-3).
 */
export async function hideMessageIfConnected({
  isConnected,
  hide,
  onLateFailure,
}: {
  isConnected: boolean;
  hide: () => Promise<void>;
  onLateFailure: () => void;
}): Promise<HideMessageResult> {
  if (!isConnected) {
    return 'offline';
  }
  const hiding = hide();
  try {
    await withTimeout(hiding, HIDE_MESSAGE_TIMEOUT_MS);
    return 'hidden';
  } catch (error) {
    if (error instanceof TimeoutError) {
      hiding.catch(onLateFailure);
      return 'timeout';
    }
    return 'failed';
  }
}
