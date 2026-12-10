/** Caracteres restantes a partir dos quais o contador aparece (900 de 1000). */
export const COUNTER_VISIBLE_FROM_REMAINING = 100;

export type CharacterCounter = { label: string; isAtLimit: boolean };

/** Contador do composer: só aparece perto do limite ("962/1000"). */
export function characterCounter(
  length: number,
  maxLength: number,
): CharacterCounter | null {
  if (length < maxLength - COUNTER_VISIBLE_FROM_REMAINING) {
    return null;
  }
  return { label: `${length}/${maxLength}`, isAtLimit: length >= maxLength };
}
