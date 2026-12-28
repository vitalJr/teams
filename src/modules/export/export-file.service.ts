import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  EXPORT_BUTTON_LABEL,
  type ExportCancellation,
} from '../../lib/data-export';

/**
 * Pasta do cache só dos arquivos exportados. Não é apagada logo depois do
 * compartilhamento: no Android o app escolhido pode ler o arquivo depois;
 * cada geração nova (e a limpeza local da exclusão) apaga a anterior.
 */
const exportDirectory = () => new Directory(Paths.cache, 'data-export');

/** Apaga os arquivos de exportações anteriores. Uma sobra no cache não é erro (o sistema limpa). */
export function deleteExportFiles(): void {
  try {
    const directory = exportDirectory();
    if (directory.exists) {
      directory.delete();
    }
  } catch (error) {
    console.error(error);
  }
}

/**
 * Grava o `.json` no aparelho e abre o menu de compartilhamento do sistema
 * (FR-DEL-003). Nada é enviado a terceiros pelo app: o usuário escolhe o
 * destino (BR-DEL-006). Resolve quando o menu fecha, com ou sem escolha.
 */
export async function shareExportFile(
  content: string,
  fileName: string,
  cancellation: ExportCancellation,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Compartilhamento indisponível neste aparelho.');
  }
  deleteExportFiles();
  const directory = exportDirectory();
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, fileName);
  await file.write(content);
  cancellation.throwIfCancelled();
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: EXPORT_BUTTON_LABEL,
  });
}
