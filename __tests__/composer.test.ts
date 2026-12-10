import { characterCounter } from '../src/lib/composer';

describe('characterCounter', () => {
  it('should stay hidden below 900 characters', () => {
    expect(characterCounter(899, 1000)).toBeNull();
  });

  it('should appear from 900 characters', () => {
    expect(characterCounter(900, 1000)).toEqual({
      label: '900/1000',
      isAtLimit: false,
    });
  });

  it('should flag the limit', () => {
    expect(characterCounter(1000, 1000)).toEqual({
      label: '1000/1000',
      isAtLimit: true,
    });
  });
});
