// Comentários (STEP-SOC-06, FR-SOC-011, FR-SOC-012, BR-SOC-008): gravações
// W42/W43, quem apaga, intervalo, textos e a lista exibida.
import {
  arrivedCommentIds,
  buildCommentDeletion,
  buildCommentWrite,
  buildMyCommentEntryRemoval,
  canDeleteComment,
  canSendComment,
  commentAccessibilityLabel,
  commentCountAccessibilityLabel,
  commentCountText,
  commentNoticeTitle,
  COMMENT_COUNTER_FROM,
  compareOldestFirst,
  isWithinCommentInterval,
  newCommentAnnouncement,
  newCommentsPillText,
  visibleComments,
  type Comment,
} from '../src/lib/comments';

const TIMESTAMP = { '.sv': 'timestamp' };
const PLUS_ONE = { increment: 1 };
const MINUS_ONE = { increment: -1 };
const POST = { authorUid: 'ana', id: 'p1' };

const comment = (id: string, createdAt: number, authorUid = 'bob'): Comment => ({
  id,
  authorUid,
  authorName: authorUid,
  text: 'Oi',
  createdAt,
});

describe('buildCommentWrite (W42)', () => {
  it('should write the comment, counter, last id and time, interval mark and socialOut entry in one update', () => {
    const changes = buildCommentWrite({
      authorUid: 'bob',
      authorName: 'Bob',
      post: POST,
      commentId: 'c1',
      text: '  Que foto linda!  ',
      timestamp: TIMESTAMP,
      countIncrement: PLUS_ONE,
    });

    expect(changes).toEqual({
      'comments/ana/p1/c1': {
        authorUid: 'bob',
        authorName: 'Bob',
        text: 'Que foto linda!',
        createdAt: TIMESTAMP,
      },
      'posts/ana/p1/commentCount': PLUS_ONE,
      'posts/ana/p1/lastCommentId': 'c1',
      'posts/ana/p1/lastCommentAt': TIMESTAMP,
      'socialRate/bob/comment': { at: TIMESTAMP, id: 'c1' },
      'socialOut/bob/comments/c1': { postAuthorUid: 'ana', postId: 'p1' },
    });
  });
});

describe('buildCommentDeletion (W43)', () => {
  it('should remove my own comment with −1, the removed id and my socialOut entry', () => {
    const changes = buildCommentDeletion({
      myUid: 'bob',
      post: POST,
      comment: { id: 'c1', authorUid: 'bob' },
      countDecrement: MINUS_ONE,
    });

    expect(changes).toEqual({
      'comments/ana/p1/c1': null,
      'posts/ana/p1/commentCount': MINUS_ONE,
      'posts/ana/p1/lastRemovedCommentId': 'c1',
      'socialOut/bob/comments/c1': null,
    });
  });

  it('should not touch the author’s socialOut when the post owner deletes', () => {
    const changes = buildCommentDeletion({
      myUid: 'ana',
      post: POST,
      comment: { id: 'c1', authorUid: 'bob' },
      countDecrement: MINUS_ONE,
    });

    expect(changes).not.toHaveProperty('socialOut/bob/comments/c1');
    expect(changes).not.toHaveProperty('socialOut/ana/comments/c1');
  });

  it('should remove only my loose entry after the race (comment already gone)', () => {
    expect(buildMyCommentEntryRemoval('bob', 'c1')).toEqual({ 'socialOut/bob/comments/c1': null });
  });
});

describe('canDeleteComment (FR-SOC-012)', () => {
  it('should let the comment author delete on any post', () => {
    expect(canDeleteComment({ authorUid: 'bob' }, 'ana', 'bob')).toBe(true);
  });

  it('should let the post owner delete any comment', () => {
    expect(canDeleteComment({ authorUid: 'bob' }, 'ana', 'ana')).toBe(true);
  });

  it('should not let anyone else delete', () => {
    expect(canDeleteComment({ authorUid: 'bob' }, 'ana', 'carol')).toBe(false);
  });
});

describe('canSendComment', () => {
  it('should disable sending an empty or blank comment', () => {
    expect(canSendComment('')).toBe(false);
    expect(canSendComment('   ')).toBe(false);
  });

  it('should enable sending with text', () => {
    expect(canSendComment('Oi')).toBe(true);
  });
});

describe('isWithinCommentInterval (BR-SOC-008)', () => {
  it('should be within 5 s of the last comment', () => {
    expect(isWithinCommentInterval(10000, 14999)).toBe(true);
  });

  it('should be free after 5 s or without a previous comment', () => {
    expect(isWithinCommentInterval(10000, 15000)).toBe(false);
    expect(isWithinCommentInterval(null, 15000)).toBe(false);
  });

  it('should show the counter from 90% of the 500 characters', () => {
    expect(COMMENT_COUNTER_FROM).toBe(450);
  });
});

describe('texts', () => {
  it('should hide the count with 0 and use the singular for 1', () => {
    expect(commentCountText(0)).toBeNull();
    expect(commentCountText(1)).toBe('1 comentário');
    expect(commentCountText(3)).toBe('3 comentários');
  });

  it('should label the count button', () => {
    expect(commentCountAccessibilityLabel(3)).toBe('3 comentários, ver comentários');
  });

  it('should write the pill, announcement, notice title and item label', () => {
    expect(newCommentsPillText(1)).toBe('1 novo comentário');
    expect(newCommentsPillText(2)).toBe('2 novos comentários');
    expect(newCommentAnnouncement('Bruno')).toBe('Novo comentário de Bruno');
    expect(commentNoticeTitle('Bruno')).toBe('Bruno comentou sua postagem');
    expect(commentAccessibilityLabel('Bruno', 'Hoje, 10:12', 'Oi')).toBe(
      'Comentário de Bruno, Hoje, 10:12: Oi',
    );
  });
});

describe('visibleComments', () => {
  it('should sort oldest first, ties by id', () => {
    const list = visibleComments([comment('c3', 3), comment('c2', 1), comment('c1', 1)], new Set());

    expect(list.map(item => item.id)).toEqual(['c1', 'c2', 'c3']);
    expect(compareOldestFirst(comment('a', 1), comment('a', 1))).toBe(0);
  });

  it('should hide comments by blocked or deleted authors (they still count on the post)', () => {
    const list = visibleComments([comment('c1', 1, 'frank'), comment('c2', 2)], new Set(['frank']));

    expect(list.map(item => item.id)).toEqual(['c2']);
  });
});

describe('arrivedCommentIds (BR-SOC-013)', () => {
  it('should mark comments of others created after the screen opened', () => {
    const ids = arrivedCommentIds(
      [comment('old', 5), comment('new', 20), comment('mine', 30, 'ana')],
      10,
      'ana',
    );

    expect([...ids]).toEqual(['new']);
  });

  it('should mark nothing before the first load', () => {
    expect(arrivedCommentIds([comment('c1', 20)], null, 'ana').size).toBe(0);
  });
});
