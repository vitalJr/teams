/** Maior número exibido num contador; acima dele, "99+" (BR-UNR-002). */
export const BADGE_MAX = 99;

/** Texto do contador, ou `null` quando não há o que mostrar (0 ou negativo). */
export function badgeLabel(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}
