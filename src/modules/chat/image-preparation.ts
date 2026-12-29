import {
  ImageManipulator,
  SaveFormat,
  type ImageRef,
} from 'expo-image-manipulator';
import { AppError } from '../../lib/errors';
import type { PickedImage } from '../profile/photo-picker';
import { IMAGE_MAX_DIMENSION, type PreparedImage } from './chat.schema';
import {
  encodeWithinLimit,
  fitsFullImage,
  fitsThumbnail,
  fullImageSize,
  FULL_IMAGE_QUALITIES,
  thumbnailSize,
  THUMBNAIL_QUALITIES,
} from './image-compression';

/** Imagem grande demais mesmo comprimida, ou que não pôde ser lida (FR-ATT-001, §9). */
export const IMAGE_UNUSABLE_MESSAGE =
  'Não foi possível enviar esta imagem. Escolha outra.';

export const unusable = () =>
  new AppError('image-unusable', IMAGE_UNUSABLE_MESSAGE);

/** Redimensiona só quando a imagem passa do tamanho pedido. */
export async function resizeIfLarger(
  image: ImageRef,
  target: { width: number; height: number },
): Promise<ImageRef> {
  if (image.width <= target.width && image.height <= target.height) {
    return image;
  }
  return ImageManipulator.manipulate(image).resize(target).renderAsync();
}

/** Codifica em JPEG até caber; devolve a data URL e as dimensões salvas. */
export async function encodeImage(
  image: ImageRef,
  qualities: readonly number[],
  fits: (dataUrl: string) => boolean,
) {
  let saved = { width: image.width, height: image.height };
  const dataUrl = await encodeWithinLimit(
    async quality => {
      const result = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: quality,
        base64: true,
      });
      saved = { width: result.width, height: result.height };
      // Quebras de linha no base64 ficariam fora do formato das regras.
      return (result.base64 ?? '').replace(/\s/g, '');
    },
    qualities,
    fits,
  );
  if (dataUrl === null) {
    throw unusable();
  }
  return { dataUrl, ...saved };
}

/**
 * Comprime a foto escolhida para o envio (BR-ATT-001, BR-ATT-002): JPEG de até
 * 1024 px e 200.000 caracteres e miniatura de até 64 px e 6.000 caracteres,
 * cada uma com uma nova tentativa de qualidade menor. A foto é lida já reduzida
 * (sem carregar os 12 MP na memória). Não cabe ou não pode ser lida → "Não foi
 * possível enviar esta imagem. Escolha outra.".
 */
export async function prepareChatImage(
  picked: PickedImage,
): Promise<PreparedImage> {
  try {
    const decoded = await ImageManipulator.manipulate(picked.uri, {
      maxWidth: IMAGE_MAX_DIMENSION,
      maxHeight: IMAGE_MAX_DIMENSION,
    }).renderAsync();
    const full = await resizeIfLarger(decoded, fullImageSize(decoded));
    const encodedFull = await encodeImage(
      full,
      FULL_IMAGE_QUALITIES,
      fitsFullImage,
    );
    const thumbnail = await resizeIfLarger(full, thumbnailSize(full));
    const encodedThumbnail = await encodeImage(
      thumbnail,
      THUMBNAIL_QUALITIES,
      fitsThumbnail,
    );
    return {
      fullImage: encodedFull.dataUrl,
      thumbnail: encodedThumbnail.dataUrl,
      width: encodedFull.width,
      height: encodedFull.height,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error(error);
    throw unusable();
  }
}
