// Fotos, o álbum automático (STEP-SOC-07, FR-SOC-013, BR-SOC-009): textos e
// a largura das fotos na grade.
import {
  albumPhotoAccessibilityLabel,
  albumTileWidth,
  albumTitle,
  PHOTO_PAGE_SIZE,
} from '../src/lib/photos';

describe('albumTitle', () => {
  it('should be "Fotos de {nome}" on a contact profile', () => {
    expect(albumTitle('Ana Souza', false)).toBe('Fotos de Ana Souza');
  });

  it('should be "Minhas fotos" on my profile', () => {
    expect(albumTitle('Paula', true)).toBe('Minhas fotos');
  });
});

describe('albumPhotoAccessibilityLabel', () => {
  it('should name the owner and the date', () => {
    expect(albumPhotoAccessibilityLabel('Ana', 'Hoje, 09:30')).toBe('Foto de Ana, Hoje, 09:30');
  });
});

describe('albumTileWidth', () => {
  it('should split the width into columns without the gaps', () => {
    expect(albumTileWidth(358, 2, 8)).toBe(175);
    expect(albumTileWidth(316, 3, 8)).toBe(100);
  });

  it('should be 0 before the width is known', () => {
    expect(albumTileWidth(0, 3, 8)).toBe(0);
  });
});

describe('PHOTO_PAGE_SIZE', () => {
  it('should stay within the rule limit of 24 even with the cursor item', () => {
    expect(PHOTO_PAGE_SIZE + 1).toBeLessThanOrEqual(24);
  });
});
