// Regras do avatar de iniciais (BR-DSG-001, BR-DSG-002).

const LETTER = /\p{L}/u;

/**
 * Iniciais do nome: primeira letra da primeira palavra + primeira letra da última,
 * em maiúsculas. Com uma só palavra, 1 letra. Emojis e símbolos são ignorados;
 * sem nenhuma letra, devolve `null` (o avatar mostra um ícone de pessoa).
 */
export function initials(name: string): string | null {
  const letters = name
    .trim()
    .split(/\s+/)
    .map(word => Array.from(word).find(char => LETTER.test(char)))
    .filter((letter): letter is string => letter !== undefined);

  const first = letters[0];
  if (first === undefined) {
    return null;
  }
  const last = letters.length > 1 ? letters[letters.length - 1] ?? '' : '';
  return (first + last).toLocaleUpperCase('pt-BR');
}

/**
 * Índice estável da cor do avatar para um uid (ou chatId): soma dos códigos dos
 * caracteres, módulo o tamanho da paleta. O mesmo uid tem sempre a mesma cor.
 */
export function avatarColorIndex(uid: string, paletteSize: number): number {
  if (paletteSize <= 0) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < uid.length; i += 1) {
    sum += uid.charCodeAt(i);
  }
  return sum % paletteSize;
}
