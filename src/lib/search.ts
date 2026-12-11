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
 * própria lista.
 */
export function filterBySearch<T>(
  items: T[],
  term: string,
  fieldsOf: (item: T) => readonly string[],
): T[] {
  const needle = normalizeForSearch(searchTerm(term));
  if (needle === '') {
    return items;
  }
  return items.filter(item =>
    fieldsOf(item).some(field => normalizeForSearch(field).includes(needle)),
  );
}
