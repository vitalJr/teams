import { TimeoutError, withTimeout } from './timeout';

/**
 * `timeout`: a conexão caiu depois da checagem; o RTDB mantém a gravação na
 * fila (não dá para cancelar) e `onSettled` avisa quando ela de fato termina.
 */
export type ConnectedWriteResult = 'offline' | 'saved' | 'failed' | 'timeout';

/**
 * Gravação que exige conexão no toque (S-MSG-3): sem conexão, não grava.
 * O resultado chega em até `timeoutMs`; `onSettled(isSaved)` é chamado quando
 * a gravação termina de verdade, para a tela nunca contradizer o banco.
 */
export async function writeIfConnected({
  isConnected,
  write,
  timeoutMs,
  onSettled,
}: {
  isConnected: boolean;
  write: () => Promise<void>;
  timeoutMs: number;
  onSettled: (isSaved: boolean) => void;
}): Promise<ConnectedWriteResult> {
  if (!isConnected) {
    return 'offline';
  }
  const writing = write();
  writing.then(
    () => onSettled(true),
    () => onSettled(false),
  );
  try {
    await withTimeout(writing, timeoutMs);
    return 'saved';
  } catch (error) {
    return error instanceof TimeoutError ? 'timeout' : 'failed';
  }
}
