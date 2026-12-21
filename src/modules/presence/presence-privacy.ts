import type { PrivacySettings } from '../../lib/presence';
import { withTimeout } from '../../lib/timeout';

export type PrivacyChangeResult = 'offline' | 'saved' | 'failed';

/** Espera máxima pela confirmação da chave de privacidade (screens.md §23.2). */
export const PRIVACY_SAVE_TIMEOUT_MS = 10000;

export const PRIVACY_SAVE_FAILED_MESSAGE =
  'Não foi possível salvar. Tente de novo.';

/**
 * Troca "Mostrar online e visto por último" (W28, BR-PRS-010). Sem conexão não
 * grava nada. `showReadReceipts` segue com o valor atual (só muda no PRS-03).
 * O resultado chega em até `PRIVACY_SAVE_TIMEOUT_MS`; `onSettled` só é chamado
 * quando a gravação de fato termina (o SDK continua tentando depois do limite),
 * para a tela mostrar o valor real do banco.
 */
export async function changeShowPresence({
  isConnected,
  current,
  showPresence,
  save,
  onSettled,
}: {
  isConnected: boolean;
  current: PrivacySettings;
  showPresence: boolean;
  save: (
    settings: Pick<PrivacySettings, 'showPresence' | 'showReadReceipts'>,
  ) => Promise<void>;
  onSettled: () => void;
}): Promise<PrivacyChangeResult> {
  if (!isConnected) {
    onSettled();
    return 'offline';
  }
  const saving = save({
    showPresence,
    showReadReceipts: current.showReadReceipts,
  });
  saving.then(onSettled, onSettled);
  try {
    await withTimeout(saving, PRIVACY_SAVE_TIMEOUT_MS);
    return 'saved';
  } catch {
    return 'failed';
  }
}
