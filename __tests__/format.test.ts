import { badgeLabel } from '../src/lib/format';

describe('badgeLabel', () => {
  it('should hide the badge when the count is zero', () => {
    expect(badgeLabel(0)).toBeNull();
  });

  it('should show the exact count up to 99', () => {
    expect(badgeLabel(1)).toBe('1');
    expect(badgeLabel(99)).toBe('99');
  });

  it('should cap the label at 99+', () => {
    expect(badgeLabel(100)).toBe('99+');
  });
});
