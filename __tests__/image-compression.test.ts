import {
  IMAGE_ATTACHMENT_MAX_LENGTH,
  IMAGE_THUMBNAIL_MAX_LENGTH,
} from '../src/modules/chat/chat.schema';
import {
  encodeWithinLimit,
  fitsFullImage,
  fitsThumbnail,
  fitWithin,
  FULL_IMAGE_QUALITIES,
  fullImageSize,
  thumbnailSize,
} from '../src/modules/chat/image-compression';

const PREFIX_LENGTH = 'data:image/jpeg;base64,'.length;
/** Base64 cuja data URL tem exatamente `dataUrlLength` caracteres. */
const base64ForDataUrlOf = (dataUrlLength: number) =>
  'A'.repeat(dataUrlLength - PREFIX_LENGTH);

describe('fitWithin', () => {
  it('should shrink a 12 MP photo to 1024 px on the longest side (BR-ATT-002)', () => {
    expect(fullImageSize({ width: 4000, height: 3000 })).toEqual({
      width: 1024,
      height: 768,
    });
  });

  it('should keep the ratio of a portrait photo', () => {
    expect(fullImageSize({ width: 3000, height: 4000 })).toEqual({
      width: 768,
      height: 1024,
    });
  });

  it('should never enlarge a small image', () => {
    expect(fullImageSize({ width: 300, height: 200 })).toEqual({
      width: 300,
      height: 200,
    });
  });

  it('should make the thumbnail 64 px on the longest side', () => {
    expect(thumbnailSize({ width: 1024, height: 768 })).toEqual({
      width: 64,
      height: 48,
    });
  });

  it('should never round a side down to zero', () => {
    expect(fitWithin({ width: 1024, height: 10 }, 64)).toEqual({
      width: 64,
      height: 1,
    });
  });
});

describe('encodeWithinLimit (full image, 200,000 characters)', () => {
  it('should use the first quality when it already fits', async () => {
    const encode = jest.fn(async () => 'AAAA');

    await expect(
      encodeWithinLimit(encode, FULL_IMAGE_QUALITIES, fitsFullImage),
    ).resolves.toBe('data:image/jpeg;base64,AAAA');
    expect(encode).toHaveBeenCalledTimes(1);
    expect(encode).toHaveBeenCalledWith(FULL_IMAGE_QUALITIES[0]);
  });

  it('should accept a full image of exactly 200,000 characters', async () => {
    const dataUrl = await encodeWithinLimit(
      async () => base64ForDataUrlOf(IMAGE_ATTACHMENT_MAX_LENGTH),
      FULL_IMAGE_QUALITIES,
      fitsFullImage,
    );

    expect(dataUrl).toHaveLength(IMAGE_ATTACHMENT_MAX_LENGTH);
  });

  it('should try once more with a lower quality when 200,001 characters do not fit', async () => {
    const encode = jest
      .fn<Promise<string>, [number]>()
      .mockResolvedValueOnce(
        base64ForDataUrlOf(IMAGE_ATTACHMENT_MAX_LENGTH + 1),
      )
      .mockResolvedValueOnce('AAAA');

    await expect(
      encodeWithinLimit(encode, FULL_IMAGE_QUALITIES, fitsFullImage),
    ).resolves.toBe('data:image/jpeg;base64,AAAA');
    expect(encode.mock.calls.map(([quality]) => quality)).toEqual([
      ...FULL_IMAGE_QUALITIES,
    ]);
    expect(FULL_IMAGE_QUALITIES[1]).toBeLessThan(FULL_IMAGE_QUALITIES[0]);
  });

  it('should give up when even the lower quality does not fit', async () => {
    const encode = jest.fn(async () =>
      base64ForDataUrlOf(IMAGE_ATTACHMENT_MAX_LENGTH + 1),
    );

    await expect(
      encodeWithinLimit(encode, FULL_IMAGE_QUALITIES, fitsFullImage),
    ).resolves.toBeNull();
    expect(encode).toHaveBeenCalledTimes(FULL_IMAGE_QUALITIES.length);
  });
});

describe('fitsThumbnail (6,000 characters)', () => {
  it('should accept a thumbnail of exactly 6,000 characters', () => {
    const dataUrl =
      'data:image/jpeg;base64,' +
      base64ForDataUrlOf(IMAGE_THUMBNAIL_MAX_LENGTH);

    expect(fitsThumbnail(dataUrl)).toBe(true);
  });

  it('should reject a thumbnail of 6,001 characters', () => {
    const dataUrl =
      'data:image/jpeg;base64,' +
      base64ForDataUrlOf(IMAGE_THUMBNAIL_MAX_LENGTH + 1);

    expect(fitsThumbnail(dataUrl)).toBe(false);
  });

  it('should reject a data URL that is not base64 JPEG', () => {
    expect(fitsThumbnail('data:image/png;base64,AAAA')).toBe(false);
    expect(fitsFullImage('data:image/jpeg;base64,AA AA')).toBe(false);
  });
});
