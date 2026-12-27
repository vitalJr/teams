import type { PrivacySettings } from '../../lib/presence';
import { withTimeout } from '../../lib/timeout';

export type PrivacyChangeResult = 'offline' | 'saved' | 'failed';

/** Espera máxima pela confirmação da chave de privacidade (screens.md §23.2). */
export const PRIVACY_SAVE_TIMEOUT_MS = 10000;

export const PRIVACY_SAVE_FAILED_MESSAGE =
  'Não foi possível salvar. Tente de novo.';

/** As chaves da Privacidade (FR-PRS-004). */
export type PrivacySwitches = Pick<
  PrivacySettings,
  'showPresence' | 'showReadReceipts'
>;

/**
 * Troca uma chave de Privacidade ("Mostrar online e visto por último" ou
 * "Confirmações de leitura"; W28, BR-PRS-010), mantendo a outra com o valor
 * atual. Sem conexão não grava nada. O resultado chega em até
 * `PRIVACY_SAVE_TIMEOUT_MS`; `onSettled` só é chamado quando a gravação de
 * fato termina (o SDK continua tentando depois do limite), para a tela
 * mostrar o valor real do banco.
 */
export async function changePrivacySetting({
  isConnected,
  current,
  change,
  save,
  onSettled,
}: {
  isConnected: boolean;
  current: PrivacySettings;
  change: Partial<PrivacySwitches>;
  save: (settings: PrivacySwitches) => Promise<void>;
  onSettled: () => void;
}): Promise<PrivacyChangeResult> {
  if (!isConnected) {
    onSettled();
    return 'offline';
  }
  const saving = save({
    showPresence: current.showPresence,
    showReadReceipts: current.showReadReceipts,
    ...change,
  });
  saving.then(onSettled, onSettled);
  try {
    await withTimeout(saving, PRIVACY_SAVE_TIMEOUT_MS);
    return 'saved';
  } catch {
    return 'failed';
  }
}
