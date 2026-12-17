import {
  EditProfileInputSchema,
  PROFILE_PHOTO_PREFIX,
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

  it('should reject a photo without the JPEG prefix or over 20000 characters', () => {
    expect(
      PublicProfileSchema.safeParse({
        ...profile,
        photo: 'data:image/png;base64,AAAA',
      }).success,
    ).toBe(false);
    const tooLong =
      PROFILE_PHOTO_PREFIX + 'A'.repeat(20001 - PROFILE_PHOTO_PREFIX.length);
    expect(
      PublicProfileSchema.safeParse({ ...profile, photo: tooLong }).success,
    ).toBe(false);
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
