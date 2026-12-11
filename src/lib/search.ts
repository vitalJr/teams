// Busca local nas listas já carregadas (BR-SRC-001 a BR-SRC-004).

/** Texto pronto para comparar: sem acentos e em minúsculas ("JOSÉ" → "jose"). */
export function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Termo sem os espaços das pontas; vazio quando é só espaço (BR-SRC-002). */
export function searchTerm(input: string): string {
  return input.trim();
}

/**
 * Filtra a lista pelos textos de cada item, sem diferenciar maiúsculas nem acentos,
 * mantendo a ordem original (BR-SRC-003). Termo vazio ou só com espaços devolve a
 * própria lista. `alsoMatches` recebe o termo já normalizado e acrescenta outra
 * forma de o item corresponder (ex.: mensagens carregadas, FR-SRC-004); o item
 * aparece uma vez só (BR-SRC-009).
 */
export function filterBySearch<T>(
  items: T[],
  term: string,
  fieldsOf: (item: T) => readonly string[],
  alsoMatches?: (item: T, needle: string) => boolean,
): T[] {
  const needle = normalizeForSearch(searchTerm(term));
  if (needle === '') {
    return items;
  }
  return items.filter(
    item =>
      fieldsOf(item).some(field =>
        normalizeForSearch(field).includes(needle),
      ) ||
      (alsoMatches?.(item, needle) ?? false),
  );
}
