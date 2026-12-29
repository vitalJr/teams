import {
  discardMessage,
  photoChangeAfterRemove,
  saveResultMessage,
  shownPhoto,
  stillPending,
  type PartOutcome,
  type PhotoChange,
} from '../src/modules/profile/profile-save';

const saved: PartOutcome = { status: 'saved' };
const failed: PartOutcome = { status: 'failed', message: 'Erro do nome.' };
const unconfirmed: PartOutcome = { status: 'unconfirmed' };
const NEW_PHOTO: PhotoChange = {
  kind: 'set',
  photo: 'data:image/jpeg;base64,AAAA',
};
const REMOVAL: PhotoChange = { kind: 'remove' };

describe('saveResultMessage: only the name (§13.11.4)', () => {
  it.each([
    [saved, null],
    [failed, 'Erro do nome.'],
    [
      unconfirmed,
      'Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo.',
    ],
  ])('should map %p', (outcome, message) => {
    expect(saveResultMessage({ name: outcome }, null)).toBe(message);
  });
});

describe('saveResultMessage: only the photo (BR-PRF-013)', () => {
  it.each([
    ['set', saved, null],
    ['set', failed, 'Não foi possível salvar a foto. Tente novamente.'],
    [
      'set',
      unconfirmed,
      'Não foi possível confirmar a alteração. Se a conexão voltar, a nova foto será salva.',
    ],
    ['remove', saved, null],
    ['remove', failed, 'Não foi possível remover a foto. Tente novamente.'],
    [
      'remove',
      unconfirmed,
      'Não foi possível confirmar a alteração. Se a conexão voltar, a foto será removida.',
    ],
  ] as const)('should map %s / %p', (kind, outcome, message) => {
    expect(saveResultMessage({ photo: outcome }, kind)).toBe(message);
  });
});

describe('saveResultMessage: name and new photo (BR-PRF-010)', () => {
  it.each([
    [saved, saved, null],
    [
      saved,
      failed,
      'Nome salvo. Não foi possível salvar a foto. Tente novamente.',
    ],
    [
      saved,
      unconfirmed,
      'Nome salvo. Não foi possível confirmar a foto. Se a conexão voltar, a nova foto será salva.',
    ],
    [
      failed,
      saved,
      'Foto salva. Não foi possível salvar o nome. Tente novamente.',
    ],
    [
      unconfirmed,
      saved,
      'Foto salva. Não foi possível confirmar o nome. Se a conexão voltar, o novo nome será salvo.',
    ],
    [
      failed,
      failed,
      'Não foi possível salvar o nome nem a foto. Tente novamente.',
    ],
    [
      unconfirmed,
      unconfirmed,
      'Não foi possível confirmar as alterações. Se a conexão voltar, elas serão salvas.',
    ],
    [
      failed,
      unconfirmed,
      'Não foi possível salvar o nome. Se a conexão voltar, a nova foto será salva. Tente novamente.',
    ],
    [
      unconfirmed,
      failed,
      'Não foi possível salvar a foto. Se a conexão voltar, o novo nome será salvo. Tente novamente.',
    ],
  ])('should map name %p and photo %p', (name, photo, message) => {
    expect(saveResultMessage({ name, photo }, 'set')).toBe(message);
  });
});

describe('saveResultMessage: name and photo removal', () => {
  it.each([
    [saved, saved, null],
    [
      saved,
      failed,
      'Nome salvo. Não foi possível remover a foto. Tente novamente.',
    ],
    [
      saved,
      unconfirmed,
      'Nome salvo. Não foi possível confirmar a remoção da foto. Se a conexão voltar, a foto será removida.',
    ],
    [
      failed,
      saved,
      'Foto removida. Não foi possível salvar o nome. Tente novamente.',
    ],
    [
      unconfirmed,
      saved,
      'Foto removida. Não foi possível confirmar o nome. Se a conexão voltar, o novo nome será salvo.',
    ],
    [
      failed,
      failed,
      'Não foi possível salvar o nome nem remover a foto. Tente novamente.',
    ],
    [
      unconfirmed,
      unconfirmed,
      'Não foi possível confirmar as alterações. Se a conexão voltar, elas serão salvas.',
    ],
    [
      failed,
      unconfirmed,
      'Não foi possível salvar o nome. Se a conexão voltar, a foto será removida. Tente novamente.',
    ],
    [
      unconfirmed,
      failed,
      'Não foi possível remover a foto. Se a conexão voltar, o novo nome será salvo. Tente novamente.',
    ],
  ])('should map name %p and removal %p', (name, photo, message) => {
    expect(saveResultMessage({ name, photo }, 'remove')).toBe(message);
  });
});

describe('stillPending (BR-PRF-011)', () => {
  const sent = { name: 'Ana Lima', photo: NEW_PHOTO };

  it('should leave nothing pending when both were saved', () => {
    expect(stillPending(sent, { name: saved, photo: saved })).toEqual({
      name: undefined,
      photo: undefined,
    });
  });

  it('should keep only the photo when the name was saved and the photo failed', () => {
    expect(stillPending(sent, { name: saved, photo: failed })).toEqual({
      name: undefined,
      photo: NEW_PHOTO,
    });
  });

  it('should keep an unconfirmed part pending', () => {
    expect(stillPending(sent, { name: unconfirmed, photo: saved })).toEqual({
      name: 'Ana Lima',
      photo: undefined,
    });
  });

  it('should not invent parts that were not sent', () => {
    expect(stillPending({ photo: REMOVAL }, { photo: failed })).toEqual({
      name: undefined,
      photo: REMOVAL,
    });
  });
});

describe('stillPending with the rich profile (STEP-SOC-01)', () => {
  const richProfile = { mood: 'Feliz', aboutMe: '', interests: '' };

  it('should drop the rich profile once it was saved', () => {
    expect(
      stillPending({ name: 'Ana', richProfile }, { name: saved, richProfile: saved }),
    ).toEqual({ name: undefined, photo: undefined, richProfile: undefined });
  });

  it('should keep only the rich profile when the name was saved and W32 failed', () => {
    expect(
      stillPending({ name: 'Ana', richProfile }, { name: saved, richProfile: failed }),
    ).toEqual({ name: undefined, photo: undefined, richProfile });
  });

  it('should keep the name when only the rich profile was saved', () => {
    expect(
      stillPending({ name: 'Ana', richProfile }, { name: failed, richProfile: saved }),
    ).toEqual({ name: 'Ana', photo: undefined, richProfile: undefined });
  });
});

describe('photo on the screen (§13.11.1)', () => {
  const SAVED_PHOTO = 'data:image/jpeg;base64,BBBB';

  it('should make a removal pending when there is a saved photo', () => {
    expect(photoChangeAfterRemove(SAVED_PHOTO)).toEqual(REMOVAL);
  });

  it('should drop the change when removing a photo that was only chosen now', () => {
    expect(photoChangeAfterRemove(undefined)).toBeNull();
  });

  it('should show the saved photo without a pending change', () => {
    expect(shownPhoto(SAVED_PHOTO, null)).toBe(SAVED_PHOTO);
  });

  it('should show the new photo while it is pending', () => {
    expect(shownPhoto(SAVED_PHOTO, NEW_PHOTO)).toBe(NEW_PHOTO.photo);
  });

  it('should show the initials while a removal is pending', () => {
    expect(shownPhoto(SAVED_PHOTO, REMOVAL)).toBeUndefined();
  });
});

describe('discardMessage', () => {
  it.each([
    [true, null, 'O novo nome não será salvo.'],
    [false, NEW_PHOTO, 'A nova foto não será salva.'],
    [false, REMOVAL, 'A foto não será removida.'],
    [true, NEW_PHOTO, 'As alterações não serão salvas.'],
    [true, REMOVAL, 'As alterações não serão salvas.'],
  ] as const)(
    'should say what is pending (name %s, photo %p)',
    (isNameChanged, photo, message) => {
      expect(discardMessage(isNameChanged, photo)).toBe(message);
    },
  );
});

describe('discardMessage with the rich profile (STEP-SOC-01)', () => {
  it('should use the general message when only the rich profile changed', () => {
    expect(discardMessage(false, null, true)).toBe('As alterações não serão salvas.');
  });

  it('should use the general message when the name and the rich profile changed', () => {
    expect(discardMessage(true, null, true)).toBe('As alterações não serão salvas.');
  });
});
