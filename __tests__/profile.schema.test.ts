import {
  EditProfileInputSchema,
  PHOTO_UNUSABLE_MESSAGE,
  PROFILE_PHOTO_PREFIX,
  ProfilePhotoSchema,
  PublicProfileSchema,
} from '../src/modules/profile/profile.schema';

describe('PublicProfileSchema', () => {
  const profile = { name: 'Ana', updatedAt: 1765000000000 };

  it('should accept a profile without photo', () => {
    expect(PublicProfileSchema.parse(profile)).toEqual(profile);
  });

  it('should accept a profile with a compact photo', () => {
    const photo = `${PROFILE_PHOTO_PREFIX}AAAA`;
    expect(PublicProfileSchema.parse({ ...profile, photo }).photo).toBe(photo);
  });

  it('should drop an invalid photo but keep the name', () => {
    for (const photo of [
      'data:image/png;base64,AAAA',
      PROFILE_PHOTO_PREFIX + 'A'.repeat(20504 - PROFILE_PHOTO_PREFIX.length),
      42,
    ]) {
      const parsed = PublicProfileSchema.parse({ ...profile, photo });
      expect(parsed.photo).toBeUndefined();
      expect(parsed.name).toBe('Ana');
    }
  });

  it('should reject an empty name or a name over 60 characters', () => {
    expect(
      PublicProfileSchema.safeParse({ ...profile, name: '' }).success,
    ).toBe(false);
    expect(
      PublicProfileSchema.safeParse({ ...profile, name: 'a'.repeat(61) })
        .success,
    ).toBe(false);
    expect(
      PublicProfileSchema.safeParse({ ...profile, name: 'a'.repeat(60) })
        .success,
    ).toBe(true);
  });

  it('should reject a missing or non-numeric updatedAt', () => {
    expect(PublicProfileSchema.safeParse({ name: 'Ana' }).success).toBe(false);
    expect(
      PublicProfileSchema.safeParse({ ...profile, updatedAt: '2026-12-17' })
        .success,
    ).toBe(false);
  });
});

describe('EditProfileInputSchema', () => {
  it('should trim the name (BR-PRF-001)', () => {
    expect(EditProfileInputSchema.parse({ name: '  Ana Souza ' }).name).toBe(
      'Ana Souza',
    );
  });

  it('should reject an empty name with the sign up message', () => {
    const result = EditProfileInputSchema.safeParse({ name: '   ' });
    expect(result.error?.issues[0]?.message).toBe('Informe seu nome.');
  });

  it('should accept 60 characters and reject 61', () => {
    expect(
      EditProfileInputSchema.safeParse({ name: 'A'.repeat(60) }).success,
    ).toBe(true);
    const result = EditProfileInputSchema.safeParse({ name: 'A'.repeat(61) });
    expect(result.error?.issues[0]?.message).toBe(
      'O nome pode ter no máximo 60 caracteres.',
    );
  });
});

describe('ProfilePhotoSchema', () => {
  const jpeg = (length: number) =>
    PROFILE_PHOTO_PREFIX + 'A'.repeat(length - PROFILE_PHOTO_PREFIX.length);

  it('should accept a base64 JPEG data URL up to 20503 characters', () => {
    expect(ProfilePhotoSchema.safeParse(jpeg(20503)).success).toBe(true);
    expect(
      ProfilePhotoSchema.safeParse(`${PROFILE_PHOTO_PREFIX}/9j/4A+Q==`).success,
    ).toBe(true);
  });

  it('should accept the data URL of a 15 KiB JPEG (Q-DM-4 = B)', () => {
    // 15.360 bytes (múltiplo de 3) viram 4 × 15.360 / 3 = 20.480 caracteres base64.
    const photo = PROFILE_PHOTO_PREFIX + '/w8A'.repeat(15360 / 3);
    expect(photo.length).toBe(20503);
    expect(ProfilePhotoSchema.safeParse(photo).success).toBe(true);
  });

  it('should reject over 20503 characters with the FR-PRF-002 message', () => {
    const result = ProfilePhotoSchema.safeParse(jpeg(20504));
    expect(result.error?.issues[0]?.message).toBe(PHOTO_UNUSABLE_MESSAGE);
  });

  it('should reject a wrong prefix, empty data, invalid characters or padding', () => {
    for (const photo of [
      'data:image/png;base64,AAAA',
      PROFILE_PHOTO_PREFIX,
      `${PROFILE_PHOTO_PREFIX}AA AA`,
      `${PROFILE_PHOTO_PREFIX}AAAA===`,
      '',
    ]) {
      expect(ProfilePhotoSchema.safeParse(photo).success).toBe(false);
    }
  });
});
