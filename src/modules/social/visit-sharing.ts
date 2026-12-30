import { withTimeout } from '../../lib/timeout';
import { VISIT_SETTING_TIMEOUT_MS } from '../../lib/visits';

export type VisitSharingResult = 'offline' | 'saved' | 'failed';

/**
 * Liga ou desliga "Compartilhar minhas visitas" (W45/W46, BR-SOC-010): sem
 * conexão não grava nada; o resultado chega em até 10 s, e `onSettled` só é
 * chamado quando a gravação termina de fato (o SDK continua tentando depois
 * do limite), para a chave mostrar o valor real do banco, como no PRS.
 */
export async function changeVisitSharing({
  isConnected,
  save,
  onSettled,
}: {
  isConnected: boolean;
  save: () => Promise<void>;
  onSettled: () => void;
}): Promise<VisitSharingResult> {
  if (!isConnected) {
    onSettled();
    return 'offline';
  }
  const saving = save();
  saving.then(onSettled, onSettled);
  try {
    await withTimeout(saving, VISIT_SETTING_TIMEOUT_MS);
    return 'saved';
  } catch {
    return 'failed';
  }
}
