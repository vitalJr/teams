// Gestos do aviso dentro do app (screens.md §19, "Gestos").

/** Movimento máximo, nos dois eixos, que ainda conta como toque. */
export const NOTICE_TAP_SLOP = 8;
/** Deslocamento para cima que dispensa ao soltar. */
export const NOTICE_DISMISS_DISTANCE = -24;
/** Velocidade para cima (px/ms) que dispensa ao soltar. */
export const NOTICE_DISMISS_VELOCITY = -0.5;
/** Quanto o cartão desce, no máximo, ao ser puxado para baixo (resistência). */
export const NOTICE_MAX_PULL_DOWN = 8;

export type NoticeRelease = 'tap' | 'dismiss' | 'return';

/** O que acontece ao soltar o dedo, pelo deslocamento e pela velocidade. */
export function noticeRelease(
  dx: number,
  dy: number,
  vy: number,
): NoticeRelease {
  if (Math.abs(dx) < NOTICE_TAP_SLOP && Math.abs(dy) < NOTICE_TAP_SLOP) {
    return 'tap';
  }
  if (dy <= NOTICE_DISMISS_DISTANCE || vy <= NOTICE_DISMISS_VELOCITY) {
    return 'dismiss';
  }
  return 'return';
}

/** Posição do cartão durante o arraste: para cima segue o dedo; para baixo, até 8. */
export function noticeDragOffset(dy: number): number {
  return Math.min(dy, NOTICE_MAX_PULL_DOWN);
}
