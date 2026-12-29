// Aviso de recado novo (STEP-SOC-02, BR-SOC-013): o que vira evento a partir
// do recado mais recente de `scraps/me`.
import type { Scrap } from '../src/lib/scraps';
import { createScrapNoticeTracker } from '../src/modules/notices/scrap-notices';

const scrap = (id: string, createdAt: number, authorUid = 'bruno'): Scrap => ({
  id,
  authorUid,
  authorName: 'Bruno',
  text: 'oi',
  createdAt,
});
const nobodyDeleted = () => false;

describe('createScrapNoticeTracker', () => {
  it('should take the first list as the base, without events', () => {
    const tracker = createScrapNoticeTracker('me');
    expect(tracker.next([scrap('s1', 10)], nobodyDeleted)).toEqual([]);
  });

  it('should turn a newer scrap into an event for my profile', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([scrap('s1', 10)], nobodyDeleted);
    expect(tracker.next([scrap('s2', 20)], nobodyDeleted)).toEqual([
      {
        kind: 'scrap',
        ownerUid: 'me',
        scrapId: 's2',
        authorUid: 'bruno',
        authorName: 'Bruno',
        text: 'oi',
        isAuthorDeleted: false,
      },
    ]);
  });

  it('should notify the first scrap of an empty profile', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    expect(tracker.next([scrap('s1', 5)], nobodyDeleted)).toHaveLength(1);
  });

  it('should not notify when the newest scrap is deleted and an older one shows up', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([scrap('s2', 20)], nobodyDeleted);
    expect(tracker.next([scrap('s1', 10)], nobodyDeleted)).toEqual([]);
  });

  it('should not notify the same scrap twice', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    tracker.next([scrap('s1', 10)], nobodyDeleted);
    expect(tracker.next([scrap('s1', 10)], nobodyDeleted)).toEqual([]);
  });

  it('should start a new base after the list fails or is not ready', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([scrap('s1', 10)], nobodyDeleted);
    tracker.next(undefined, nobodyDeleted);
    expect(tracker.next([scrap('s2', 20)], nobodyDeleted)).toEqual([]);
  });

  it('should flag an author already known as deleted', () => {
    const tracker = createScrapNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    const [event] = tracker.next([scrap('s1', 10, 'gone')], uid => uid === 'gone');
    expect(event?.isAuthorDeleted).toBe(true);
  });
});
