import {
  nameChangeWrite,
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
