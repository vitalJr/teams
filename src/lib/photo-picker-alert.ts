import { Linking } from 'react-native';
import {
  PHOTO_PERMISSION_MESSAGES,
  PICKER_UNAVAILABLE_MESSAGE,
  type PhotoSource,
} from '../modules/profile/photo-picker';
import { showAlert } from './blocking-overlays';

/** Câmera ou galeria que não abriu, ou permissão negada. */
export type PhotoPickerNotice =
  | { kind: 'permission'; source: PhotoSource }
  | { kind: 'unavailable' };

/** Permissão negada → explicação + "Abrir ajustes"; seletor que não abriu → erro genérico. */
export function showPhotoPickerNotice(notice: PhotoPickerNotice): void {
  if (notice.kind === 'unavailable') {
    showAlert(PICKER_UNAVAILABLE_MESSAGE);
    return;
  }
  showAlert(PHOTO_PERMISSION_MESSAGES[notice.source], undefined, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Abrir ajustes',
      onPress: () => {
        Linking.openSettings().catch(error => console.error(error));
      },
    },
  ]);
}
