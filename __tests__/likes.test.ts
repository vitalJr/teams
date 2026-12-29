// Curtidas, regras puras (STEP-SOC-05, FR-SOC-010, BR-SOC-007, W40/W41).
import {
  buildLikeWrite,
  buildUnlikeWrite,
  displayedLike,
  isOverrideOutdated,
  likeCountAccessibilityLabel,
  likeCountText,
  likeFailedMessage,
  visibleLikes,
  type LikeOverride,
} from '../src/lib/likes';

const TIMESTAMP = { '.sv': 'timestamp' };

describe('likeCountText', () => {
  it('should hide the line with 0 likes', () => {
    expect(likeCountText(0)).toBeNull();
  });

  it('should use the singular for 1 like', () => {
    expect(likeCountText(1)).toBe('1 curtida');
  });

  it('should use the plural from 2 likes', () => {
    expect(likeCountText(12)).toBe('12 curtidas');
  });
});

describe('likeCountAccessibilityLabel', () => {
  it('should say the count and what the tap does', () => {
    expect(likeCountAccessibilityLabel(12)).toBe('12 curtidas, ver quem curtiu');
  });
});

describe('likeFailedMessage', () => {
  it('should name the action that failed', () => {
    expect(likeFailedMessage(true)).toBe('Não foi possível curtir. Tente de novo.');
    expect(likeFailedMessage(false)).toBe('Não foi possível descurtir. Tente de novo.');
  });
});

describe('buildLikeWrite (W40)', () => {
  it('should write the like, +1 and the socialOut entry in one operation', () => {
    const changes = buildLikeWrite({
      likerUid: 'bob',
      likerName: 'Bob',
      postAuthorUid: 'ana',
      postId: 'p1',
      timestamp: TIMESTAMP,
      countIncrement: { increment: 1 },
    });

    expect(changes).toEqual({
      'likes/ana/p1/bob': { authorName: 'Bob', createdAt: TIMESTAMP },
      'posts/ana/p1/likeCount': { increment: 1 },
      'socialOut/bob/likes/p1': { postAuthorUid: 'ana' },
    });
  });
});

describe('buildUnlikeWrite (W41)', () => {
  it('should remove the like and the entry and decrement the counter', () => {
    const changes = buildUnlikeWrite({
      likerUid: 'bob',
      postAuthorUid: 'ana',
      postId: 'p1',
      countDecrement: { increment: -1 },
    });

    expect(changes).toEqual({
      'likes/ana/p1/bob': null,
      'posts/ana/p1/likeCount': { increment: -1 },
      'socialOut/bob/likes/p1': null,
    });
  });
});

describe('visibleLikes', () => {
  const like = (uid: string, createdAt: number) => ({ uid, authorName: uid, createdAt });

  it('should hide blocked and deleted people and show the newest first', () => {
    const shown = visibleLikes(
      [like('bob', 1), like('frank', 3), like('carol', 2)],
      new Set(['frank']),
    );

    expect(shown.map(visible => visible.uid)).toEqual(['carol', 'bob']);
  });

  it('should return an empty list when everyone is hidden', () => {
    expect(visibleLikes([like('frank', 1)], new Set(['frank']))).toEqual([]);
  });
});

describe('displayedLike', () => {
  const override = (extra: Partial<LikeOverride> = {}): LikeOverride => ({
    isLiked: true,
    baseCount: 4,
    baseIsLiked: false,
    postLikeCount: 4,
    ...extra,
  });

  it('should show the read count and the listener state without taps', () => {
    expect(
      displayedLike({ postLikeCount: 4, isLikedByListener: true }),
    ).toEqual({ isLiked: true, count: 4 });
  });

  it('should add 1 when the desired state turned liked', () => {
    expect(
      displayedLike({ postLikeCount: 4, isLikedByListener: false, override: override() }),
    ).toEqual({ isLiked: true, count: 5 });
  });

  it('should subtract 1 when the desired state turned unliked', () => {
    expect(
      displayedLike({
        postLikeCount: 4,
        isLikedByListener: true,
        override: override({ isLiked: false, baseIsLiked: true }),
      }),
    ).toEqual({ isLiked: false, count: 3 });
  });

  it('should keep the base count when the desired state is back to the first one', () => {
    expect(
      displayedLike({
        postLikeCount: 4,
        isLikedByListener: false,
        override: override({ isLiked: false }),
      }),
    ).toEqual({ isLiked: false, count: 4 });
  });

  it('should never show less than 0', () => {
    expect(
      displayedLike({
        postLikeCount: 0,
        isLikedByListener: true,
        override: override({ isLiked: false, baseIsLiked: true, baseCount: 0 }),
      }).count,
    ).toBe(0);
  });
});

describe('isOverrideOutdated', () => {
  const override: LikeOverride = { isLiked: true, baseCount: 4, baseIsLiked: false, postLikeCount: 4 };

  it('should be outdated when the live post brought another count', () => {
    expect(isOverrideOutdated(override, 5)).toBe(true);
  });

  it('should stay while the post keeps the count seen on the first tap', () => {
    expect(isOverrideOutdated(override, 4)).toBe(false);
  });
});
