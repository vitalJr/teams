import { hasNameChange } from '../src/modules/profile/edit-profile';

describe('hasNameChange (BR-PRF-007)', () => {
  it('should not count the same name as a change', () => {
    expect(hasNameChange('Ana', 'Ana')).toBe(false);
  });

  it('should ignore the spaces at the ends', () => {
    expect(hasNameChange(' Ana ', 'Ana')).toBe(false);
  });

  it('should count a different case as a change', () => {
    expect(hasNameChange('ana', 'Ana')).toBe(true);
  });

  it('should count a new name as a change', () => {
    expect(hasNameChange('Ana Souza', 'Ana')).toBe(true);
  });

  it('should count an empty field as a change, so the tap shows the error', () => {
    expect(hasNameChange('   ', 'Ana')).toBe(true);
  });

  it('should not count an untouched old name with spaces at the ends as a change', () => {
    expect(hasNameChange(' Ana ', ' Ana ')).toBe(false);
  });

  it('should count a valid name as a change for an old empty stored name', () => {
    expect(hasNameChange('Ana', '')).toBe(true);
  });
});
