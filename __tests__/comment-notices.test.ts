// Aviso de comentário novo ao dono da postagem (STEP-SOC-06, BR-SOC-013, A40).
import type { Post } from '../src/lib/posts';
import {
  createCommentNoticeTracker,
  toCommentNotice,
  type CommentNoticeEvent,
} from '../src/modules/notices/comment-notices';
import {
  noticeContentFor,
  shouldShowNotice,
  type NoticeContext,
} from '../src/modules/notices/in-app-notices';

const post = (id: string, lastCommentId?: string, lastCommentAt?: number): Post => ({
  id,
  authorUid: 'ana',
  createdAt: 1,
  likeCount: 0,
  commentCount: 1,
  lastCommentId,
  lastCommentAt,
});

const event = (overrides: Partial<CommentNoticeEvent> = {}): CommentNoticeEvent => ({
  kind: 'comment',
  ownerUid: 'ana',
  postId: 'p1',
  commentId: 'c2',
  authorUid: 'bruno',
  authorName: 'Bruno',
  text: 'Que foto linda!',
  isAuthorDeleted: false,
  ...overrides,
});

const context = (overrides: Partial<NoticeContext> = {}): NoticeContext => ({
  myUid: 'ana',
  openChatPeerUid: null,
  contactIds: new Set(['bruno']),
  isQuiet: false,
  isOfflineBannerVisible: false,
  isBlockingOverlayOpen: false,
  ...overrides,
});

describe('createCommentNoticeTracker', () => {
  it('should take the first list as the baseline', () => {
    const tracker = createCommentNoticeTracker();

    expect(tracker.next([post('p1', 'c1', 10)])).toEqual([]);
  });

  it('should point at the new comment when lastCommentAt goes up', () => {
    const tracker = createCommentNoticeTracker();
    tracker.next([post('p1', 'c1', 10)]);

    expect(tracker.next([post('p2', 'c2', 20)])).toEqual([{ postId: 'p2', commentId: 'c2' }]);
  });

  it('should not warn when a deletion brings an older post to the top', () => {
    const tracker = createCommentNoticeTracker();
    tracker.next([post('p1', 'c1', 10)]);

    expect(tracker.next([post('p0', 'c0', 5)])).toEqual([]);
  });

  it('should start over after the list fails or before it arrives', () => {
    const tracker = createCommentNoticeTracker();
    tracker.next([post('p1', 'c1', 10)]);
    tracker.next(undefined);

    expect(tracker.next([post('p2', 'c2', 20)])).toEqual([]);
  });

  it('should treat posts without comments as 0', () => {
    const tracker = createCommentNoticeTracker();
    tracker.next([post('p1')]);

    expect(tracker.next([post('p1', 'c1', 3)])).toEqual([{ postId: 'p1', commentId: 'c1' }]);
  });
});

describe('toCommentNotice', () => {
  it('should build the notice from the comment read', () => {
    const notice = toCommentNotice(
      'ana',
      { postId: 'p1', commentId: 'c2' },
      { id: 'c2', authorUid: 'bruno', authorName: 'Bruno', text: 'Oi', createdAt: 5 },
      () => false,
    );

    expect(notice).toMatchObject({ kind: 'comment', postId: 'p1', authorUid: 'bruno', text: 'Oi' });
  });

  it('should give no notice when the comment is already gone', () => {
    expect(toCommentNotice('ana', { postId: 'p1', commentId: 'c2' }, null, () => false)).toBeNull();
  });
});

describe('shouldShowNotice (comment)', () => {
  it('should warn the post owner in another screen', () => {
    expect(shouldShowNotice(event(), context())).toBe(true);
  });

  it('should not warn with that post open (it enters live, Q-SOC-7 = A)', () => {
    expect(shouldShowNotice(event(), context({ openPost: { authorUid: 'ana', postId: 'p1' } }))).toBe(false);
  });

  it('should warn with another post open', () => {
    expect(shouldShowNotice(event(), context({ openPost: { authorUid: 'ana', postId: 'p9' } }))).toBe(true);
  });

  it('should not warn for my own comment, a blocked author or a deleted author', () => {
    expect(shouldShowNotice(event({ authorUid: 'ana' }), context())).toBe(false);
    expect(shouldShowNotice(event(), context({ blockedIds: new Set(['bruno']) }))).toBe(false);
    expect(shouldShowNotice(event({ isAuthorDeleted: true }), context())).toBe(false);
  });

  it('should not warn in background or with the offline banner', () => {
    expect(shouldShowNotice(event(), context({ isQuiet: true }))).toBe(false);
    expect(shouldShowNotice(event(), context({ isOfflineBannerVisible: true }))).toBe(false);
  });
});

describe('noticeContentFor (comment)', () => {
  it('should show "{nome} comentou sua postagem" with the text and open the post', () => {
    const content = noticeContentFor(event());

    expect(content.title).toBe('Bruno comentou sua postagem');
    expect(content.text).toBe('Que foto linda!');
    expect(content.target).toEqual({ kind: 'post', authorUid: 'ana', postId: 'p1' });
    expect(content.hint).toBe('Abre a postagem.');
  });
});
