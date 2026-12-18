import { File, Paths } from 'expo-file-system';
// `saveToLibraryAsync` (só do módulo legado) grava sem precisar ler a galeria.
import * as MediaLibrary from 'expo-media-library/legacy';

/** Resultado de "Salvar no aparelho" (FR-ATT-005). */
export type ImageSaveOutcome = 'saved' | 'permission-denied' | 'failed';

const WRITE_ONLY = true;
const IMAGE_PERMISSIONS: MediaLibrary.GranularPermission[] = ['photo'];
const JPEG_DATA_URL_PREFIX = 'data:image/jpeg;base64,';

/**
 * Salva a imagem da sessão na galeria do aparelho, pedindo só a permissão de
 * gravação. A galeria só aceita arquivo: a imagem em memória (data URL) é
 * escrita num arquivo temporário do cache, apagado depois.
 */
export async function saveImageToDevice(
  imageUri: string,
  messageId: string,
): Promise<ImageSaveOutcome> {
  try {
    const permission = await MediaLibrary.requestPermissionsAsync(
      WRITE_ONLY,
      IMAGE_PERMISSIONS,
    );
    if (!permission.granted) {
      return 'permission-denied';
    }
    // Uma imagem local já em arquivo (ex.: enviada por mim) vai direto.
    if (imageUri.startsWith('file://')) {
      await MediaLibrary.saveToLibraryAsync(imageUri);
      return 'saved';
    }
    if (!imageUri.startsWith(JPEG_DATA_URL_PREFIX)) {
      return 'failed';
    }
    await saveDataUrl(imageUri.slice(JPEG_DATA_URL_PREFIX.length), messageId);
    return 'saved';
  } catch (error) {
    console.error(error);
    return 'failed';
  }
}

async function saveDataUrl(base64: string, messageId: string) {
  const temporaryFile = new File(Paths.cache, `prosa-${messageId}.jpg`);
  try {
    await temporaryFile.write(base64, { encoding: 'base64' });
    await MediaLibrary.saveToLibraryAsync(temporaryFile.uri);
  } finally {
    deleteQuietly(temporaryFile);
  }
}

// Sobrar um arquivo no cache não afeta o resultado: o sistema limpa o cache.
function deleteQuietly(file: File) {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.error(error);
  }
}

/** A permissão de gravação já foi dada (conferência ao voltar dos ajustes). */
export async function isSavePermissionGranted(): Promise<boolean> {
  const permission = await MediaLibrary.getPermissionsAsync(
    WRITE_ONLY,
    IMAGE_PERMISSIONS,
  );
  return permission.granted;
}
