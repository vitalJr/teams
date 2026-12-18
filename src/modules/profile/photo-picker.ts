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

/** Explicação da permissão negada, com "Abrir ajustes" (screens.md §13.11.3). */
export const PHOTO_PERMISSION_MESSAGES: Record<PhotoSource, string> = {
  camera: 'Permita o acesso à câmera para tirar uma foto.',
  library: 'Permita o acesso às fotos para escolher uma imagem.',
};

/** A câmera ou a galeria não abriu: sem texto próprio no design, o erro genérico. */
export const PICKER_UNAVAILABLE_MESSAGE =
  'Ocorreu um erro inesperado. Tente novamente.';

export type PickOutcome =
  | { status: 'picked'; image: PickedImage }
  | { status: 'cancelled' }
  | { status: 'permission-denied' }
  // A câmera ou a galeria não abriu (ex.: aparelho sem câmera).
  | { status: 'unavailable' };

// Recorte quadrado no seletor nativo; a qualidade final é decidida depois.
const PROFILE_PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 1,
};

// Imagem do chat: vai como foi escolhida, sem recorte (S-ATT-3).
export const CHAT_PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: false,
  quality: 1,
};

/**
 * Abre a câmera ou a galeria. Câmera: pede a permissão (sem janela nova se já
 * foi negada). Galeria: o seletor do sistema não exige permissão nas versões
 * atuais; se ele recusar abrir, a permissão de fotos é pedida e, dada, o
 * seletor é aberto de novo. Padrão: o recorte quadrado da foto de perfil.
 */
export async function pickImage(
  source: PhotoSource,
  pickerOptions: ImagePicker.ImagePickerOptions = PROFILE_PICKER_OPTIONS,
): Promise<PickOutcome> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission-denied' };
    }
    return launch(ImagePicker.launchCameraAsync, pickerOptions);
  }
  try {
    return toOutcome(await ImagePicker.launchImageLibraryAsync(pickerOptions));
  } catch {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission-denied' };
    }
    return launch(ImagePicker.launchImageLibraryAsync, pickerOptions);
  }
}

async function launch(
  openPicker: (
    options: ImagePicker.ImagePickerOptions,
  ) => Promise<ImagePicker.ImagePickerResult>,
  pickerOptions: ImagePicker.ImagePickerOptions,
): Promise<PickOutcome> {
  try {
    return toOutcome(await openPicker(pickerOptions));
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
