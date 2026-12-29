import { Directory, File, Paths } from 'expo-file-system';
import {
  addPreview,
  parsePreviewCacheIndex,
  removePreview,
  touchPreview,
  type PreviewCacheIndex,
} from '../../lib/preview-cache-index';

// Cache das prévias no aparelho (BR-SOC-018): a prévia nunca muda (S-SOC-3),
// então fica guardada pelo id da postagem, inclusive depois de fechar o app.
// Um arquivo por prévia e um índice com o tamanho e o último uso (S-SOC-19).

const INDEX_FILE_NAME = 'index.json';

const cacheDirectory = () => new Directory(Paths.cache, 'post-previews');
const previewFile = (key: string) => new File(cacheDirectory(), `${key}.txt`);
const indexFile = () => new File(cacheDirectory(), INDEX_FILE_NAME);

let index: PreviewCacheIndex | null = null;

function loadIndex(): PreviewCacheIndex {
  if (index !== null) {
    return index;
  }
  try {
    const file = indexFile();
    index = file.exists ? parsePreviewCacheIndex(JSON.parse(file.textSync())) : {};
  } catch (error) {
    console.error(error);
    index = {};
  }
  return index;
}

function saveIndex(next: PreviewCacheIndex) {
  index = next;
  try {
    const directory = cacheDirectory();
    directory.create({ intermediates: true, idempotent: true });
    indexFile().writeSync(JSON.stringify(next));
  } catch (error) {
    console.error(error);
  }
}

function deleteFile(key: string) {
  try {
    const file = previewFile(key);
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.error(error);
  }
}

/** A prévia guardada no aparelho, ou `null` (nunca guardada ou o arquivo sumiu). */
export async function readCachedPreview(key: string): Promise<string | null> {
  const current = loadIndex();
  if (current[key] === undefined) {
    return null;
  }
  try {
    const file = previewFile(key);
    if (!file.exists) {
      saveIndex(removePreview(current, key));
      return null;
    }
    const dataUrl = await file.text();
    saveIndex(touchPreview(loadIndex(), key, Date.now()));
    return dataUrl;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** Guarda a prévia; acima de 50 MB saem as usadas há mais tempo. */
export function cachePreview(key: string, dataUrl: string): void {
  try {
    cacheDirectory().create({ intermediates: true, idempotent: true });
    previewFile(key).writeSync(dataUrl);
  } catch (error) {
    console.error(error);
    return;
  }
  const { index: next, evictedKeys } = addPreview(
    loadIndex(),
    key,
    dataUrl.length,
    Date.now(),
  );
  evictedKeys.forEach(deleteFile);
  saveIndex(next);
}

/** Tira do cache a prévia de uma postagem que o app encontrou apagada. */
export function forgetCachedPreview(key: string): void {
  const current = loadIndex();
  if (current[key] === undefined) {
    return;
  }
  deleteFile(key);
  saveIndex(removePreview(current, key));
}

/** Apaga o cache inteiro: sair da conta (BR-ACS-005) e exclusão (S-DEL-6). */
export function clearPreviewCache(): void {
  index = {};
  try {
    const directory = cacheDirectory();
    if (directory.exists) {
      directory.delete();
    }
  } catch (error) {
    console.error(error);
  }
}
