// Índice LRU do cache de prévias no aparelho (BR-SOC-018, S-SOC-19).
import {
  addPreview,
  parsePreviewCacheIndex,
  PREVIEW_CACHE_MAX_BYTES,
  removePreview,
  touchPreview,
} from '../src/lib/preview-cache-index';

describe('parsePreviewCacheIndex', () => {
  it('should keep only well-formed entries', () => {
    expect(
      parsePreviewCacheIndex({ good: { size: 10, usedAt: 1 }, bad: { size: 'x' }, other: 3 }),
    ).toEqual({ good: { size: 10, usedAt: 1 } });
  });

  it('should return an empty index for anything else', () => {
    expect(parsePreviewCacheIndex(null)).toEqual({});
  });
});

describe('touchPreview', () => {
  it('should update the last use of a known preview', () => {
    expect(touchPreview({ key: { size: 10, usedAt: 1 } }, 'key', 5)).toEqual({
      key: { size: 10, usedAt: 5 },
    });
  });

  it('should leave the index unchanged for an unknown preview', () => {
    const index = { key: { size: 10, usedAt: 1 } };
    expect(touchPreview(index, 'other', 5)).toBe(index);
  });
});

describe('removePreview', () => {
  it('should remove only the given preview', () => {
    expect(
      removePreview({ first: { size: 1, usedAt: 1 }, second: { size: 1, usedAt: 2 } }, 'first'),
    ).toEqual({ second: { size: 1, usedAt: 2 } });
  });
});

describe('addPreview', () => {
  it('should add without evicting while under the limit', () => {
    const result = addPreview({ old: { size: 10, usedAt: 1 } }, 'new', 10, 2, 100);

    expect(result.evictedKeys).toEqual([]);
    expect(Object.keys(result.index)).toEqual(['old', 'new']);
  });

  it('should evict the least recently used first until it fits', () => {
    const result = addPreview(
      {
        oldest: { size: 40, usedAt: 1 },
        middle: { size: 40, usedAt: 2 },
        newest: { size: 40, usedAt: 3 },
      },
      'added',
      40,
      4,
      100,
    );

    expect(result.evictedKeys).toEqual(['oldest', 'middle']);
    expect(Object.keys(result.index).sort()).toEqual(['added', 'newest']);
  });

  it('should never evict the preview just added', () => {
    const result = addPreview({}, 'huge', 500, 1, 100);

    expect(result.evictedKeys).toEqual([]);
    expect(result.index).toHaveProperty('huge');
  });

  it('should use 50 MB as the default limit', () => {
    expect(PREVIEW_CACHE_MAX_BYTES).toBe(52428800);
  });
});
