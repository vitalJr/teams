import { ImageManipulator } from 'expo-image-manipulator';
import { AppError } from '../../lib/errors';
import { PREVIEW_MAX_SIDE, type PreparedPostPhoto } from '../../lib/posts';
import { IMAGE_MAX_DIMENSION } from '../chat/chat.schema';
import {
  fitsFullImage,
  fitWithin,
  fullImageSize,
  FULL_IMAGE_QUALITIES,
} from '../chat/image-compression';
import {
  encodeImage,
  resizeIfLarger,
  unusable,
} from '../chat/image-preparation';
import type { PickedImage } from '../profile/photo-picker';
import { PostPreviewImageSchema } from './posts.schema';

/** Qualidades JPEG da prévia, em ordem: a segunda é a nova tentativa menor. */
export const PREVIEW_QUALITIES = [0.6, 0.35] as const;

/** A prévia cabe nas regras (até 54.639 caracteres, BR-SOC-005)? */
export const fitsPreview = (dataUrl: string) =>
  PostPreviewImageSchema.safeParse(dataUrl).success;

/**
 * Foto de uma postagem (BR-SOC-005), com a mesma compressão do chat
 * (BR-ATT-002): completa até 1024 px e 200.000 caracteres, e a prévia das
 * listas até 480 px e 54.639 caracteres (S-SOC-5). Não cabe ou não pode ser
 * lida → "Não foi possível enviar esta imagem. Escolha outra.".
 */
export async function preparePostPhoto(
  picked: PickedImage,
): Promise<PreparedPostPhoto> {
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
    const preview = await resizeIfLarger(full, fitWithin(full, PREVIEW_MAX_SIDE));
    const encodedPreview = await encodeImage(
      preview,
      PREVIEW_QUALITIES,
      fitsPreview,
    );
    return {
      fullImage: encodedFull.dataUrl,
      preview: encodedPreview.dataUrl,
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
