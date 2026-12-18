// Estados de "Salvar no aparelho" no visualizador (FR-ATT-005, screens.md §17.11).

export type ImageSaveState =
  | 'idle'
  | 'saving'
  | 'saved'
  | 'failed'
  | 'permission-denied';

export type ImageSaveEvent =
  | { type: 'start' }
  | { type: 'finish'; outcome: 'saved' | 'failed' | 'permission-denied' }
  /** O app voltou ao primeiro plano com a permissão dada (ex.: nos ajustes). */
  | { type: 'permission-granted' }
  | { type: 'dismiss' };

export const IMAGE_SAVED_TEXT = 'Imagem salva.';
export const IMAGE_SAVE_FAILED_TEXT =
  'Não foi possível salvar a imagem. Tente novamente.';
export const SAVE_PERMISSION_TEXT =
  'Permita o acesso às fotos para salvar a imagem.';
export const OPEN_SETTINGS_LABEL = 'Abrir ajustes';

/** Só um salvamento por vez; cada aviso substitui o anterior. */
export function imageSaveReducer(
  state: ImageSaveState,
  event: ImageSaveEvent,
): ImageSaveState {
  switch (event.type) {
    case 'start':
      return 'saving';
    case 'finish':
      return state === 'saving' ? event.outcome : state;
    case 'permission-granted':
      return state === 'permission-denied' ? 'idle' : state;
    case 'dismiss':
      return state === 'saving' ? state : 'idle';
  }
}

export type ImageSaveNotice = {
  message: string;
  /** "Abrir ajustes" (só na permissão negada). */
  hasSettingsAction: boolean;
  /** Some sozinho depois do tempo do Snackbar; o de permissão fica até a ação. */
  isTimed: boolean;
};

/** Aviso mostrado para o estado; `null` quando não há aviso. */
export function imageSaveNotice(state: ImageSaveState): ImageSaveNotice | null {
  switch (state) {
    case 'saved':
      return {
        message: IMAGE_SAVED_TEXT,
        hasSettingsAction: false,
        isTimed: true,
      };
    case 'failed':
      return {
        message: IMAGE_SAVE_FAILED_TEXT,
        hasSettingsAction: false,
        isTimed: true,
      };
    case 'permission-denied':
      return {
        message: SAVE_PERMISSION_TEXT,
        hasSettingsAction: true,
        isTimed: false,
      };
    default:
      return null;
  }
}
