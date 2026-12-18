import { bubbleCorners } from '../src/lib/bubble-corners';

describe('bubbleCorners', () => {
  it('should round every corner of a single bubble', () => {
    expect(bubbleCorners(true, 'single', 20, 4)).toEqual({
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
    });
  });

  it('should tighten the bottom right corner of my first bubble', () => {
    expect(bubbleCorners(true, 'first', 20, 4)).toEqual({
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 4,
    });
  });

  it('should tighten both left corners of a middle bubble from the contact', () => {
    expect(bubbleCorners(false, 'middle', 20, 4)).toEqual({
      borderTopLeftRadius: 4,
      borderTopRightRadius: 20,
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 20,
    });
  });

  it('should tighten the top left corner of the last bubble from the contact', () => {
    expect(bubbleCorners(false, 'last', 16, 2)).toEqual({
      borderTopLeftRadius: 2,
      borderTopRightRadius: 16,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    });
  });
});
