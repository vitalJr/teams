/**
 * Contas do zoom do visualizador de imagem (components.md, ImageViewer).
 * Pontos e deslocamentos são medidos a partir do centro da tela; a imagem é
 * desenhada com `translate` e depois `scale`, a partir do centro.
 */

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type ZoomTransform = { scale: number; offset: Point };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** Toque duplo alterna entre 1× e este zoom. */
export const DOUBLE_TAP_ZOOM = 2.5;

export const IDENTITY_TRANSFORM: ZoomTransform = {
  scale: MIN_ZOOM,
  offset: { x: 0, y: 0 },
};

/** Arrastar para baixo, em 1×, além disto fecha o visualizador. */
const DISMISS_DISTANCE = 120;
/** Ou soltar com esta velocidade para baixo (px/ms). */
const DISMISS_VELOCITY = 1;

/** Movimento máximo (px) e duração máxima (ms) de um toque simples. */
const TAP_SLOP = 10;
const TAP_MAX_DURATION_MS = 250;

/** Dois toques com menos que isto entre eles formam um toque duplo. */
export const DOUBLE_TAP_DELAY_MS = 300;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Tamanho da imagem em `contain` dentro da tela. */
export function containSize(image: Size, container: Size): Size {
  const ratio = Math.min(
    container.width / image.width,
    container.height / image.height,
  );
  return { width: image.width * ratio, height: image.height * ratio };
}

/** Mantém a imagem ampliada cobrindo a tela: não deixa arrastar além da borda. */
export function clampOffset(
  offset: Point,
  scale: number,
  content: Size,
  container: Size,
): Point {
  const maxX = Math.max(0, (content.width * scale - container.width) / 2);
  const maxY = Math.max(0, (content.height * scale - container.height) / 2);
  return { x: clamp(offset.x, -maxX, maxX), y: clamp(offset.y, -maxY, maxY) };
}

/** Novo zoom mantendo o ponto `focal` da imagem embaixo do mesmo lugar da tela. */
function zoomAround(
  from: ZoomTransform,
  fromFocal: Point,
  toFocal: Point,
  scale: number,
): Point {
  const factor = scale / from.scale;
  return {
    x: toFocal.x - factor * (fromFocal.x - from.offset.x),
    y: toFocal.y - factor * (fromFocal.y - from.offset.y),
  };
}

/**
 * Pinça: o zoom acompanha a distância entre os dedos (de 1× a 4×) e o ponto
 * entre eles segue os dedos.
 */
export function pinchTransform(
  start: ZoomTransform,
  gesture: {
    startFocal: Point;
    startDistance: number;
    focal: Point;
    distance: number;
  },
  content: Size,
  container: Size,
): ZoomTransform {
  const scale = clamp(
    (start.scale * gesture.distance) / gesture.startDistance,
    MIN_ZOOM,
    MAX_ZOOM,
  );
  const offset = zoomAround(start, gesture.startFocal, gesture.focal, scale);
  return { scale, offset: clampOffset(offset, scale, content, container) };
}

/** Arrastar com zoom move a imagem dentro dos limites. */
export function panTransform(
  start: ZoomTransform,
  delta: Point,
  content: Size,
  container: Size,
): ZoomTransform {
  const offset = { x: start.offset.x + delta.x, y: start.offset.y + delta.y };
  return {
    scale: start.scale,
    offset: clampOffset(offset, start.scale, content, container),
  };
}

/** Toque duplo: com zoom volta a 1×; em 1× amplia 2,5× no ponto tocado. */
export function doubleTapTransform(
  current: ZoomTransform,
  point: Point,
  content: Size,
  container: Size,
): ZoomTransform {
  if (current.scale > MIN_ZOOM) {
    return IDENTITY_TRANSFORM;
  }
  const offset = zoomAround(current, point, point, DOUBLE_TAP_ZOOM);
  return {
    scale: DOUBLE_TAP_ZOOM,
    offset: clampOffset(offset, DOUBLE_TAP_ZOOM, content, container),
  };
}

/** Arrastou para baixo o suficiente (ou rápido o suficiente) para fechar. */
export function shouldDismiss(distanceY: number, velocityY: number): boolean {
  return distanceY > DISMISS_DISTANCE || velocityY > DISMISS_VELOCITY;
}

/** O gesto foi um toque simples: quase sem movimento e curto. */
export function isTap(delta: Point, durationMs: number): boolean {
  return (
    Math.abs(delta.x) < TAP_SLOP &&
    Math.abs(delta.y) < TAP_SLOP &&
    durationMs < TAP_MAX_DURATION_MS
  );
}

/** Distância e ponto médio entre dois dedos. */
export function pinchPoints(
  first: Point,
  second: Point,
): { focal: Point; distance: number } {
  return {
    focal: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.hypot(second.x - first.x, second.y - first.y),
  };
}
