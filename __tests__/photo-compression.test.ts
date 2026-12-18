import {
  centerSquareCrop,
  compressToFit,
  PROFILE_PHOTO_QUALITIES,
} from '../src/modules/profile/photo-compression';
import { PROFILE_PHOTO_MAX_LENGTH } from '../src/modules/profile/profile.schema';

const PREFIX_LENGTH = 'data:image/jpeg;base64,'.length;
/** Base64 que cabe (ou não) no limite de 20.503 caracteres da data URL. */
const base64Of = (length: number) => 'A'.repeat(length);
const FITS = base64Of(PROFILE_PHOTO_MAX_LENGTH - PREFIX_LENGTH);
const TOO_BIG = base64Of(PROFILE_PHOTO_MAX_LENGTH - PREFIX_LENGTH + 4);

describe('compressToFit (BR-PRF-002)', () => {
  it('should use the first quality when it already fits', async () => {
    const encode = jest.fn(async () => 'AAAA');

    await expect(compressToFit(encode)).resolves.toBe(
      'data:image/jpeg;base64,AAAA',
    );
    expect(encode).toHaveBeenCalledTimes(1);
    expect(encode).toHaveBeenCalledWith(PROFILE_PHOTO_QUALITIES[0]);
  });

  it('should accept a photo of exactly 20.503 characters', async () => {
    const dataUrl = await compressToFit(async () => FITS);
    expect(dataUrl).toHaveLength(PROFILE_PHOTO_MAX_LENGTH);
  });

  it('should try once more with a lower quality when it does not fit', async () => {
    const encode = jest
      .fn<Promise<string>, [number]>()
      .mockResolvedValueOnce(TOO_BIG)
      .mockResolvedValueOnce('AAAA');

    await expect(compressToFit(encode)).resolves.toBe(
      'data:image/jpeg;base64,AAAA',
    );
    expect(encode.mock.calls.map(([quality]) => quality)).toEqual([
      ...PROFILE_PHOTO_QUALITIES,
    ]);
    expect(PROFILE_PHOTO_QUALITIES[1]).toBeLessThan(PROFILE_PHOTO_QUALITIES[0]);
  });

  it('should reject the image when even the lower quality does not fit', async () => {
    const encode = jest.fn(async () => TOO_BIG);

    await expect(compressToFit(encode)).rejects.toMatchObject({
      code: 'photo-unusable',
      message: 'Não foi possível usar esta imagem. Escolha outra.',
    });
    expect(encode).toHaveBeenCalledTimes(PROFILE_PHOTO_QUALITIES.length);
  });

  it('should reject an empty or invalid encoding', async () => {
    await expect(compressToFit(async () => '')).rejects.toMatchObject({
      code: 'photo-unusable',
    });
  });
});

describe('centerSquareCrop', () => {
  it('should keep a square image whole', () => {
    expect(centerSquareCrop(500, 500)).toEqual({
      originX: 0,
      originY: 0,
      width: 500,
      height: 500,
    });
  });

  it('should take the center of a landscape image', () => {
    expect(centerSquareCrop(800, 600)).toEqual({
      originX: 100,
      originY: 0,
      width: 600,
      height: 600,
    });
  });

  it('should take the center of a portrait image', () => {
    expect(centerSquareCrop(600, 801)).toEqual({
      originX: 0,
      originY: 100,
      width: 600,
      height: 600,
    });
  });
});
