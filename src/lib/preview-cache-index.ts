// Índice do cache de prévias no aparelho (BR-SOC-018, S-SOC-19): o tamanho e
// o último uso de cada prévia guardada, para sair primeiro a usada há mais
// tempo quando o total passa de 50 MB.

/** Limite do cache no aparelho (S-SOC-19). */
export const PREVIEW_CACHE_MAX_BYTES = 50 * 1024 * 1024;

export type PreviewCacheEntry = { size: number; usedAt: number };
export type PreviewCacheIndex = Readonly<Record<string, PreviewCacheEntry>>;

const isEntry = (value: unknown): value is PreviewCacheEntry =>
  typeof value === 'object' &&
  value !== null &&
  'size' in value &&
  'usedAt' in value &&
  typeof value.size === 'number' &&
  typeof value.usedAt === 'number';

/** Lê o índice guardado; o que estiver fora do formato fica de fora. */
export function parsePreviewCacheIndex(value: unknown): PreviewCacheIndex {
  if (typeof value !== 'object' || value === null) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => isEntry(entry)),
  );
}

/** Marca a prévia como usada agora (ela passa a ser a última a sair). */
export function touchPreview(
  index: PreviewCacheIndex,
  key: string,
  now: number,
): PreviewCacheIndex {
  const entry = index[key];
  return entry === undefined ? index : { ...index, [key]: { ...entry, usedAt: now } };
}

/** Tira uma prévia do índice (postagem apagada ou arquivo perdido). */
export function removePreview(
  index: PreviewCacheIndex,
  key: string,
): PreviewCacheIndex {
  const rest = { ...index };
  delete rest[key];
  return rest;
}

/**
 * Guarda uma prévia e devolve as chaves que saem para o total caber no
 * limite: primeiro as usadas há mais tempo; a nova nunca sai.
 */
export function addPreview(
  index: PreviewCacheIndex,
  key: string,
  size: number,
  now: number,
  maxBytes: number = PREVIEW_CACHE_MAX_BYTES,
): { index: PreviewCacheIndex; evictedKeys: string[] } {
  const next: Record<string, PreviewCacheEntry> = {
    ...index,
    [key]: { size, usedAt: now },
  };
  let total = Object.values(next).reduce((sum, entry) => sum + entry.size, 0);
  const evictedKeys: string[] = [];
  const oldestFirst = Object.entries(next)
    .filter(([entryKey]) => entryKey !== key)
    .sort(([, firstEntry], [, secondEntry]) => firstEntry.usedAt - secondEntry.usedAt);
  for (const [entryKey, entry] of oldestFirst) {
    if (total <= maxBytes) {
      break;
    }
    delete next[entryKey];
    total -= entry.size;
    evictedKeys.push(entryKey);
  }
  return { index: next, evictedKeys };
}
