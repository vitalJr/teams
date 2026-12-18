import {
  IMAGE_SAVE_FAILED_TEXT,
  IMAGE_SAVED_TEXT,
  imageSaveNotice,
  imageSaveReducer,
  SAVE_PERMISSION_TEXT,
} from '../src/lib/image-save';

describe('imageSaveReducer', () => {
  it('should start saving from idle', () => {
    expect(imageSaveReducer('idle', { type: 'start' })).toBe('saving');
  });

  it('should start a new save over a previous notice', () => {
    expect(imageSaveReducer('failed', { type: 'start' })).toBe('saving');
  });

  it('should show the saved state when the save succeeds', () => {
    expect(
      imageSaveReducer('saving', { type: 'finish', outcome: 'saved' }),
    ).toBe('saved');
  });

  it('should show the failed state when the save fails', () => {
    expect(
      imageSaveReducer('saving', { type: 'finish', outcome: 'failed' }),
    ).toBe('failed');
  });

  it('should show the permission state when the permission is denied', () => {
    expect(
      imageSaveReducer('saving', {
        type: 'finish',
        outcome: 'permission-denied',
      }),
    ).toBe('permission-denied');
  });

  it('should ignore a result that arrives after the notice was dismissed', () => {
    expect(
      imageSaveReducer('idle', { type: 'finish', outcome: 'saved' }),
    ).toBe('idle');
  });

  it('should clear the permission notice when coming back with the permission granted', () => {
    expect(
      imageSaveReducer('permission-denied', { type: 'permission-granted' }),
    ).toBe('idle');
  });

  it('should keep other states when the permission is granted', () => {
    expect(imageSaveReducer('saving', { type: 'permission-granted' })).toBe(
      'saving',
    );
  });

  it('should close a notice when dismissed', () => {
    expect(imageSaveReducer('saved', { type: 'dismiss' })).toBe('idle');
  });

  it('should keep saving when dismissed during a save', () => {
    expect(imageSaveReducer('saving', { type: 'dismiss' })).toBe('saving');
  });
});

describe('imageSaveNotice', () => {
  it('should show no notice while idle', () => {
    expect(imageSaveNotice('idle')).toBeNull();
  });

  it('should show no notice while saving', () => {
    expect(imageSaveNotice('saving')).toBeNull();
  });

  it('should show "Imagem salva." for a while after saving', () => {
    expect(imageSaveNotice('saved')).toEqual({
      message: IMAGE_SAVED_TEXT,
      hasSettingsAction: false,
      isTimed: true,
    });
    expect(IMAGE_SAVED_TEXT).toBe('Imagem salva.');
  });

  it('should show the generic error for a while after a failure', () => {
    expect(imageSaveNotice('failed')).toEqual({
      message: IMAGE_SAVE_FAILED_TEXT,
      hasSettingsAction: false,
      isTimed: true,
    });
    expect(IMAGE_SAVE_FAILED_TEXT).toBe(
      'Não foi possível salvar a imagem. Tente novamente.',
    );
  });

  it('should keep the explanation with "Abrir ajustes" when the permission is denied', () => {
    expect(imageSaveNotice('permission-denied')).toEqual({
      message: SAVE_PERMISSION_TEXT,
      hasSettingsAction: true,
      isTimed: false,
    });
  });
});
