// Regras puras das postagens (STEP-SOC-04, FR-SOC-007/008/009, BR-SOC-005/006, W38/W39/W49).
import {
  buildPostDeletion,
  buildPostWrite,
  canDeletePost,
  canPublishPost,
  feedTabLabel,
  hasReachedPhotoLimit,
  isStaleFeedEntry,
  isWithinPostInterval,
  mergePages,
  myProfileButtonLabel,
  oldestOf,
  postAccessibilityLabel,
  postCounterText,
  postPhotoHeight,
  unseenFeedEntries,
  type Post,
} from '../src/lib/posts';

const TIMESTAMP = { '.sv': 'timestamp' };
const PLUS_ONE = { '.sv': { increment: 1 } };
const MINUS_ONE = { '.sv': { increment: -1 } };
const PHOTO = {
  width: 800,
  height: 600,
  fullImage: 'data:image/jpeg;base64,FULL',
  preview: 'data:image/jpeg;base64,PREVIEW',
};

const post = (id: string, createdAt: number, authorUid = 'ana'): Post => ({
  id,
  authorUid,
  createdAt,
  likeCount: 0,
  commentCount: 0,
});

describe('canPublishPost', () => {
  it('should allow publishing with text', () => {
    expect(canPublishPost('Oi', false)).toBe(true);
  });

  it('should allow publishing with only a photo', () => {
    expect(canPublishPost('', true)).toBe(true);
  });

  it('should not allow publishing only spaces and no photo', () => {
    expect(canPublishPost('   \n ', false)).toBe(false);
  });
});

describe('postCounterText', () => {
  it('should hide the counter below 90% of 1000', () => {
    expect(postCounterText('a'.repeat(899))).toBeNull();
  });

  it('should show the counter from 900 characters', () => {
    expect(postCounterText('a'.repeat(900))).toBe('900/1000');
  });
});

describe('isWithinPostInterval (BR-SOC-006)', () => {
  it('should be inside the interval at 29 s', () => {
    expect(isWithinPostInterval(1000, 1000 + 29999)).toBe(true);
  });

  it('should be outside the interval at 30 s', () => {
    expect(isWithinPostInterval(1000, 1000 + 30000)).toBe(false);
  });

  it('should be outside the interval without a previous post', () => {
    expect(isWithinPostInterval(null, 5)).toBe(false);
  });
});

describe('hasReachedPhotoLimit (BR-SOC-005)', () => {
  it('should allow the 50th photo when there are 49', () => {
    expect(hasReachedPhotoLimit(49)).toBe(false);
  });

  it('should block a new photo at 50', () => {
    expect(hasReachedPhotoLimit(50)).toBe(true);
  });
});

describe('buildPostWrite (W38)', () => {
  it('should write the text post, the rate mark and the feed of me and each reader', () => {
    const changes = buildPostWrite({
      authorUid: 'ana',
      postId: 'p1',
      text: '  Olá  ',
      readerUids: ['bob', 'caio'],
      timestamp: TIMESTAMP,
      countIncrement: PLUS_ONE,
    });

    expect(changes).toEqual({
      'posts/ana/p1': { text: 'Olá', createdAt: TIMESTAMP, likeCount: 0, commentCount: 0 },
      'socialRate/ana/post': { at: TIMESTAMP, id: 'p1' },
      'feed/ana/p1': { authorUid: 'ana', createdAt: TIMESTAMP },
      'feed/bob/p1': { authorUid: 'ana', createdAt: TIMESTAMP },
      'feed/caio/p1': { authorUid: 'ana', createdAt: TIMESTAMP },
    });
  });

  it('should write the photo, the preview and the counter tied to the post', () => {
    const changes = buildPostWrite({
      authorUid: 'ana',
      postId: 'p1',
      text: '',
      photo: PHOTO,
      readerUids: [],
      timestamp: TIMESTAMP,
      countIncrement: PLUS_ONE,
    });

    expect(changes['posts/ana/p1']).toEqual({
      photo: { width: 800, height: 600 },
      createdAt: TIMESTAMP,
      likeCount: 0,
      commentCount: 0,
    });
    expect(changes['postPhotos/ana/p1']).toBe(PHOTO.fullImage);
    expect(changes['postPreviews/ana/p1']).toEqual({ image: PHOTO.preview, createdAt: TIMESTAMP });
    expect(changes['photoCounts/ana/count']).toBe(PLUS_ONE);
    expect(changes['photoCounts/ana/lastPostId']).toBe('p1');
    expect(changes['photoCounts/ana/updatedAt']).toBe(TIMESTAMP);
  });

  it('should not touch the counter for a text post', () => {
    const changes = buildPostWrite({
      authorUid: 'ana',
      postId: 'p1',
      text: 'Oi',
      readerUids: [],
      timestamp: TIMESTAMP,
      countIncrement: PLUS_ONE,
    });

    expect(Object.keys(changes).some(path => path.startsWith('photoCounts'))).toBe(false);
  });

  it('should write my own feed entry once even if I am in the readers', () => {
    const changes = buildPostWrite({
      authorUid: 'ana',
      postId: 'p1',
      text: 'Oi',
      readerUids: ['ana'],
      timestamp: TIMESTAMP,
      countIncrement: PLUS_ONE,
    });

    expect(Object.keys(changes).filter(path => path.startsWith('feed/'))).toEqual(['feed/ana/p1']);
  });
});

describe('buildPostDeletion (W39)', () => {
  it('should remove a text post, its likes and comments and the feed entries of me and the readers', () => {
    const changes = buildPostDeletion({
      authorUid: 'ana',
      post: { id: 'p1' },
      readerUids: ['bob'],
      timestamp: TIMESTAMP,
      countDecrement: MINUS_ONE,
    });

    expect(changes).toEqual({
      'posts/ana/p1': null,
      'likes/ana/p1': null,
      'comments/ana/p1': null,
      'feed/ana/p1': null,
      'feed/bob/p1': null,
    });
  });

  it('should remove the photo and the preview and decrement the counter for a photo post', () => {
    const changes = buildPostDeletion({
      authorUid: 'ana',
      post: { id: 'p1', photo: { width: 10, height: 10 } },
      readerUids: [],
      timestamp: TIMESTAMP,
      countDecrement: MINUS_ONE,
    });

    expect(changes['postPhotos/ana/p1']).toBeNull();
    expect(changes['postPreviews/ana/p1']).toBeNull();
    expect(changes['photoCounts/ana/count']).toBe(MINUS_ONE);
    expect(changes['photoCounts/ana/lastPostId']).toBe('p1');
  });
});

describe('canDeletePost (FR-SOC-009)', () => {
  it('should let the author delete', () => {
    expect(canDeletePost({ authorUid: 'ana' }, 'ana')).toBe(true);
  });

  it('should not let another person delete', () => {
    expect(canDeletePost({ authorUid: 'ana' }, 'bob')).toBe(false);
  });
});

describe('mergePages', () => {
  it('should merge pages newest first without duplicates', () => {
    const merged = mergePages({
      pages: [[post('p3', 30), post('p2', 20)], [post('p2', 20), post('p1', 10)]],
      removedIds: new Set(),
      hiddenAuthorIds: new Set(),
    });

    expect(merged.map(item => item.id)).toEqual(['p3', 'p2', 'p1']);
  });

  it('should drop removed posts and posts of hidden authors', () => {
    const merged = mergePages({
      pages: [[post('p3', 30), post('p2', 20, 'bob'), post('p1', 10)]],
      removedIds: new Set(['p1']),
      hiddenAuthorIds: new Set(['bob']),
    });

    expect(merged.map(item => item.id)).toEqual(['p3']);
  });
});

describe('oldestOf', () => {
  it('should return the oldest item', () => {
    expect(oldestOf([post('p2', 20), post('p1', 10), post('p3', 30)])?.id).toBe('p1');
  });

  it('should return null for an empty list', () => {
    expect(oldestOf([])).toBeNull();
  });
});

describe('unseenFeedEntries (FR-SOC-008)', () => {
  it('should keep only entries not on screen', () => {
    const entries = [
      { id: 'p1', authorUid: 'bob', createdAt: 1 },
      { id: 'p2', authorUid: 'bob', createdAt: 2 },
    ];

    expect(unseenFeedEntries(entries, new Set(['p1'])).map(entry => entry.id)).toEqual(['p2']);
  });
});

describe('isStaleFeedEntry (W49)', () => {
  const entry = { id: 'p1', authorUid: 'bob', createdAt: 1 };

  it('should be stale when the post is missing', () => {
    expect(isStaleFeedEntry(entry, 'missing', new Set())).toBe(true);
  });

  it('should be stale when reading the post is denied', () => {
    expect(isStaleFeedEntry(entry, 'denied', new Set())).toBe(true);
  });

  it('should be stale when the author is hidden', () => {
    expect(isStaleFeedEntry(entry, post('p1', 1, 'bob'), new Set(['bob']))).toBe(true);
  });

  it('should keep a readable post of a visible author', () => {
    expect(isStaleFeedEntry(entry, post('p1', 1, 'bob'), new Set())).toBe(false);
  });
});

describe('postPhotoHeight', () => {
  it('should keep the original proportion in the card width', () => {
    expect(postPhotoHeight({ width: 800, height: 600 }, 400, 320)).toBe(300);
  });

  it('should cap the height at 320', () => {
    expect(postPhotoHeight({ width: 600, height: 1000 }, 400, 320)).toBe(320);
  });

  it('should use the photo height capped before the layout is known', () => {
    expect(postPhotoHeight({ width: 100, height: 80 }, 0, 320)).toBe(80);
  });
});

describe('accessibility labels', () => {
  it('should read the author, the date, the text and the photo of a post', () => {
    expect(
      postAccessibilityLabel('Ana', 'Hoje, 10:00', { text: 'Oi', photo: { width: 1, height: 1 } }),
    ).toBe('Postagem de Ana, Hoje, 10:00, Oi, com foto');
  });

  it('should read "Meu perfil" alone without pending testimonials', () => {
    expect(myProfileButtonLabel(0)).toBe('Meu perfil');
  });

  it('should read the pending testimonials on "Meu perfil"', () => {
    expect(myProfileButtonLabel(2)).toBe('Meu perfil, 2 depoimentos pendentes');
  });

  it('should read the pending testimonials on the Novidades tab', () => {
    expect(feedTabLabel('Novidades', 1)).toBe('Novidades, 1 depoimento pendente');
  });
});
