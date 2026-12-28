import {
  exportFileName,
  type ExportCancellation,
} from '../../lib/data-export';
import { collectMyData } from './data-export.service';
import { shareExportFile } from './export-file.service';

/**
 * "Baixar meus dados" inteiro (STEP-DEL-03): lê (W31), gera o `.json` e abre
 * o compartilhamento. Cancelada no meio, rejeita com `ExportCancelledError`
 * e não abre o menu.
 */
export async function exportMyData(
  myUid: string,
  cancellation: ExportCancellation,
): Promise<void> {
  const now = new Date();
  const data = await collectMyData(myUid, cancellation, now);
  cancellation.throwIfCancelled();
  await shareExportFile(
    JSON.stringify(data, null, 2),
    exportFileName(now),
    cancellation,
  );
}
