import type { BubblePosition } from './message-groups';

export type BubbleCorners = {
  borderTopLeftRadius: number;
  borderTopRightRadius: number;
  borderBottomLeftRadius: number;
  borderBottomRightRadius: number;
};

/**
 * Cantos de um balão no grupo (D13): os do lado do autor (direita nas minhas,
 * esquerda nas recebidas) ficam "colados" (`tight`) onde há outro balão do
 * mesmo grupo acima ou abaixo; os demais ficam `round`.
 */
export function bubbleCorners(
  isMine: boolean,
  position: BubblePosition,
  round: number,
  tight: number,
): BubbleCorners {
  const top = position === 'middle' || position === 'last' ? tight : round;
  const bottom = position === 'first' || position === 'middle' ? tight : round;
  return {
    borderTopLeftRadius: isMine ? round : top,
    borderTopRightRadius: isMine ? top : round,
    borderBottomLeftRadius: isMine ? round : bottom,
    borderBottomRightRadius: isMine ? bottom : round,
  };
}
