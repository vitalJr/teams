import { AppError } from '../../lib/errors';
import {
  PHOTO_UNUSABLE_MESSAGE,
  PROFILE_PHOTO_PREFIX,
  ProfilePhotoSchema,
} from './profile.schema';

/** Lado da foto compacta, em px (BR-PRF-002). */
export const PROFILE_PHOTO_SIZE = 128;

/** Qualidades JPEG tentadas em ordem: a segunda é a nova tentativa menor. */
export const PROFILE_PHOTO_QUALITIES = [0.7, 0.4] as const;

/** Maior quadrado central da imagem (o seletor já recorta; isto garante o quadrado). */
export function centerSquareCrop(width: number, height: number) {
  const side = Math.min(width, height);
  return {
    originX: Math.floor((width - side) / 2),
    originY: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}

/**
 * Comprime até a data URL caber no limite (`ProfilePhotoSchema`, 15 KiB de
 * JPEG). `encode` devolve o base64 do JPEG na qualidade pedida. Se nem a
 * qualidade menor couber, falha com "Não foi possível usar esta imagem.
 * Escolha outra." (FR-PRF-002).
 */
export async function compressToFit(
  encode: (quality: number) => Promise<string>,
): Promise<string> {
  for (const quality of PROFILE_PHOTO_QUALITIES) {
    const dataUrl = PROFILE_PHOTO_PREFIX + (await encode(quality));
    if (ProfilePhotoSchema.safeParse(dataUrl).success) {
      return dataUrl;
    }
  }
  throw new AppError('photo-unusable', PHOTO_UNUSABLE_MESSAGE);
}
