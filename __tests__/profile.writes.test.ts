import {
  nameChangeWrite,
  photoChangeWrite,
  photoWithPublicProfileWrite,
  signUpProfileWrite,
} from '../src/modules/profile/profile.writes';

jest.mock('firebase/database', () => ({
  serverTimestamp: () => 'TS',
}));

describe('signUpProfileWrite (W1)', () => {
  it('should write the profile, the email index and the public profile fields', () => {
    expect(signUpProfileWrite('ana', 'Ana', 'Ana.Souza@Example.com')).toEqual({
      'users/ana': {
        name: 'Ana',
        email: 'Ana.Souza@Example.com',
        createdAt: 'TS',
      },
      'userEmails/ana,souza@example,com': 'ana',
      'publicProfiles/ana/name': 'Ana',
      'publicProfiles/ana/updatedAt': 'TS',
    });
  });
});

describe('nameChangeWrite (W2 and W1b)', () => {
  const write = nameChangeWrite('ana', 'Ana Souza', 'ana@example.com');

  it('should write the name in users and in the public profile, with the server time', () => {
    expect(write).toMatchObject({
      'users/ana/name': 'Ana Souza',
      'publicProfiles/ana/name': 'Ana Souza',
      'publicProfiles/ana/updatedAt': 'TS',
    });
  });

  it('should always rewrite the own email index, for old accounts without it', () => {
    expect(write['userEmails/ana@example,com']).toBe('ana');
  });

  it('should write the public profile by field, never the whole node (keeps the photo)', () => {
    expect(Object.keys(write)).not.toContain('publicProfiles/ana');
    expect(Object.keys(write)).not.toContain('users/ana');
  });

  it('should write nothing else', () => {
    expect(Object.keys(write).sort()).toEqual([
      'publicProfiles/ana/name',
      'publicProfiles/ana/updatedAt',
      'userEmails/ana@example,com',
      'users/ana/name',
    ]);
  });
});

describe('photoChangeWrite (W2f)', () => {
  const PHOTO = 'data:image/jpeg;base64,AAAA';

  it('should set only the photo field and the server time', () => {
    expect(photoChangeWrite('ana', PHOTO)).toEqual({
      'publicProfiles/ana/photo': PHOTO,
      'publicProfiles/ana/updatedAt': 'TS',
    });
  });

  it('should remove the photo with null and still renew updatedAt', () => {
    expect(photoChangeWrite('ana', null)).toEqual({
      'publicProfiles/ana/photo': null,
      'publicProfiles/ana/updatedAt': 'TS',
    });
  });
});

describe('photoWithPublicProfileWrite (W2f-c)', () => {
  const PHOTO = 'data:image/jpeg;base64,AAAA';

  it('should create the public profile with the stored name and the photo', () => {
    expect(photoWithPublicProfileWrite('ana', 'Ana', PHOTO)).toEqual({
      'publicProfiles/ana/name': 'Ana',
      'publicProfiles/ana/updatedAt': 'TS',
      'publicProfiles/ana/photo': PHOTO,
    });
  });

  it('should remove the photo with null', () => {
    expect(photoWithPublicProfileWrite('ana', 'Ana', null)).toMatchObject({
      'publicProfiles/ana/photo': null,
    });
  });

  it('should not touch users or the email index', () => {
    const paths = Object.keys(photoWithPublicProfileWrite('ana', 'Ana', null));
    expect(paths.every(path => path.startsWith('publicProfiles/ana/'))).toBe(
      true,
    );
  });
});
