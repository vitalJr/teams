import { avatarColorIndex, initials } from '../src/lib/avatar';

describe('initials', () => {
  it('should use the first letters of the first and last words', () => {
    expect(initials('Maria da Silva')).toBe('MS');
  });

  it('should uppercase the letters', () => {
    expect(initials('joão pedro souza')).toBe('JS');
  });

  it('should use a single letter for a single word', () => {
    expect(initials('Ana')).toBe('A');
  });

  it('should ignore extra spaces', () => {
    expect(initials('  Ana   Souza ')).toBe('AS');
  });

  it('should keep accented letters', () => {
    expect(initials('élise ávila')).toBe('ÉÁ');
  });

  it('should skip a leading emoji or symbol', () => {
    expect(initials('😀 Ana Souza')).toBe('AS');
    expect(initials('_bruno')).toBe('B');
  });

  it('should return null when the name has no letters', () => {
    expect(initials('😀 🎉')).toBeNull();
    expect(initials('   ')).toBeNull();
  });
});

describe('avatarColorIndex', () => {
  it('should always return the same index for the same uid', () => {
    expect(avatarColorIndex('uid-123', 8)).toBe(avatarColorIndex('uid-123', 8));
  });

  it('should stay inside the palette', () => {
    for (const uid of ['a', 'zz', 'Xy9-Long_uid', '']) {
      const index = avatarColorIndex(uid, 8);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(8);
    }
  });

  it('should spread different uids over the palette', () => {
    expect(avatarColorIndex('a', 8)).not.toBe(avatarColorIndex('b', 8));
  });

  it('should return 0 for an empty palette', () => {
    expect(avatarColorIndex('abc', 0)).toBe(0);
  });
});
