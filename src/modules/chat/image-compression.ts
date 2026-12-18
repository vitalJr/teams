import {
  AttachmentSchema,
  IMAGE_DATA_URL_PREFIX,
  IMAGE_MAX_DIMENSION,
  MessageImageSchema,
} from './chat.schema';

/** Lado maior da miniatura, em px (BR-ATT-002). */
export const THUMBNAIL_MAX_SIDE = 64;

/** Qualidades JPEG da imagem completa, em ordem: a segunda é a nova tentativa menor. */
export const FULL_IMAGE_QUALITIES = [0.7, 0.4] as const;

/** Qualidades JPEG da miniatura, em ordem: a segunda é a nova tentativa menor. */
export const THUMBNAIL_QUALITIES = [0.6, 0.3] as const;

export type ImageSize = { width: number; height: number };

/**
 * Tamanho que cabe num quadrado de `maxSide`, sem ampliar e mantendo a
 * proporção; nenhum lado fica abaixo de 1. Ex.: 4000×3000 em 1024 → 1024×768.
 */
export function fitWithin(size: ImageSize, maxSide: number): ImageSize {
  const scale = Math.min(1, maxSide / Math.max(size.width, size.height));
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

/** Tamanho da imagem completa: até 1024 px no lado maior (BR-ATT-002). */
export const fullImageSize = (size: ImageSize) =>
  fitWithin(size, IMAGE_MAX_DIMENSION);

/** Tamanho da miniatura: até 64 px no lado maior (BR-ATT-002). */
export const thumbnailSize = (size: ImageSize) =>
  fitWithin(size, THUMBNAIL_MAX_SIDE);

/**
 * Codifica com cada qualidade, em ordem, até a data URL passar em `fits`.
 * `encode` devolve o base64 do JPEG. Devolve `null` quando nem a menor cabe.
 */
export async function encodeWithinLimit(
  encode: (quality: number) => Promise<string>,
  qualities: readonly number[],
  fits: (dataUrl: string) => boolean,
): Promise<string | null> {
  for (const quality of qualities) {
    const dataUrl = IMAGE_DATA_URL_PREFIX + (await encode(quality));
    if (fits(dataUrl)) {
      return dataUrl;
    }
  }
  return null;
}

/** A imagem completa cabe nas regras (até 200.000 caracteres, BR-ATT-002)? */
export const fitsFullImage = (dataUrl: string) =>
  AttachmentSchema.safeParse(dataUrl).success;

/** A miniatura cabe nas regras (até 6.000 caracteres, BR-ATT-002)? */
export const fitsThumbnail = (dataUrl: string) =>
  MessageImageSchema.shape.thumbnail.safeParse(dataUrl).success;
