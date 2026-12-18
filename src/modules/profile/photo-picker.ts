import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { AppError } from '../../lib/errors';
import {
  centerSquareCrop,
  compressToFit,
  PROFILE_PHOTO_SIZE,
} from './photo-compression';
import { PHOTO_UNUSABLE_MESSAGE } from './profile.schema';

/** De onde vem a foto: cada uma tem a sua permissão (screens.md §13.11.3). */
export type PhotoSource = 'camera' | 'library';

export type PickedImage = { uri: string; width: number; height: number };

export type PickOutcome =
  | { status: 'picked'; image: PickedImage }
  | { status: 'cancelled' }
  | { status: 'permission-denied' }
  // A câmera ou a galeria não abriu (ex.: aparelho sem câmera).
  | { status: 'unavailable' };

// Recorte quadrado no seletor nativo; a qualidade final é decidida depois.
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 1,
};

/**
 * Abre a câmera ou a galeria. Câmera: pede a permissão (sem janela nova se já
 * foi negada). Galeria: o seletor do sistema não exige permissão nas versões
 * atuais; se ele recusar abrir, a permissão de fotos é pedida e, dada, o
 * seletor é aberto de novo.
 */
export async function pickImage(source: PhotoSource): Promise<PickOutcome> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission-denied' };
    }
    return launch(ImagePicker.launchCameraAsync);
  }
  try {
    return toOutcome(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  } catch {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission-denied' };
    }
    return launch(ImagePicker.launchImageLibraryAsync);
  }
}

async function launch(
  openPicker: (
    options: ImagePicker.ImagePickerOptions,
  ) => Promise<ImagePicker.ImagePickerResult>,
): Promise<PickOutcome> {
  try {
    return toOutcome(await openPicker(PICKER_OPTIONS));
  } catch (error) {
    console.error(error);
    return { status: 'unavailable' };
  }
}

function toOutcome(result: ImagePicker.ImagePickerResult): PickOutcome {
  const asset = result.canceled ? undefined : result.assets[0];
  return asset === undefined
    ? { status: 'cancelled' }
    : {
        status: 'picked',
        image: { uri: asset.uri, width: asset.width, height: asset.height },
      };
}

/** A permissão desta origem já foi dada (conferência ao voltar para o app). */
export async function isPhotoPermissionGranted(
  source: PhotoSource,
): Promise<boolean> {
  const permission =
    source === 'camera'
      ? await ImagePicker.getCameraPermissionsAsync()
      : await ImagePicker.getMediaLibraryPermissionsAsync();
  return permission.granted;
}

/**
 * Foto compacta da imagem escolhida (BR-PRF-002): quadrado central, 128 px,
 * JPEG até 15 KiB. Imagem que não pode ser lida, ou que não cabe, falha com
 * "Não foi possível usar esta imagem. Escolha outra.".
 */
export async function prepareProfilePhoto(image: PickedImage): Promise<string> {
  try {
    const rendered = await ImageManipulator.manipulate(image.uri)
      .crop(centerSquareCrop(image.width, image.height))
      .resize({ width: PROFILE_PHOTO_SIZE, height: PROFILE_PHOTO_SIZE })
      .renderAsync();
    return await compressToFit(async quality => {
      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: quality,
        base64: true,
      });
      return saved.base64 ?? '';
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error(error);
    throw new AppError('photo-unusable', PHOTO_UNUSABLE_MESSAGE);
  }
}
