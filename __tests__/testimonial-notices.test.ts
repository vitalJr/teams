// Aviso de depoimento pendente (STEP-SOC-03, BR-SOC-013): o que vira evento a
// partir de `testimonialsPending/me`.
import type { PendingTestimonial } from '../src/lib/testimonials';
import { createTestimonialNoticeTracker } from '../src/modules/notices/testimonial-notices';

const pending = (
  authorUid: string,
  updatedAt: number,
  wasApproved = false,
): PendingTestimonial => ({
  authorUid,
  authorName: authorUid === 'bruno' ? 'Bruno' : 'Carla',
  text: 'oi',
  createdAt: 1,
  updatedAt,
  wasApproved,
});
const nobodyDeleted = () => false;

describe('createTestimonialNoticeTracker', () => {
  it('should take the first list as the base, without events', () => {
    const tracker = createTestimonialNoticeTracker('me');
    expect(tracker.next([pending('bruno', 10)], nobodyDeleted)).toEqual([]);
  });

  it('should turn a testimonial from a new author into a "new" event', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    expect(tracker.next([pending('bruno', 20)], nobodyDeleted)).toEqual([
      {
        kind: 'testimonial',
        ownerUid: 'me',
        authorUid: 'bruno',
        authorName: 'Bruno',
        isEdit: false,
        isAuthorDeleted: false,
      },
    ]);
  });

  it('should turn a newer updatedAt of a pending author into an "edited" event', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([pending('bruno', 10)], nobodyDeleted);
    expect(tracker.next([pending('bruno', 30)], nobodyDeleted)).toEqual([
      expect.objectContaining({ authorUid: 'bruno', isEdit: true }),
    ]);
  });

  it('should mark an edited approved testimonial back in pending as "edited" (wasApproved)', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    expect(tracker.next([pending('bruno', 30, true)], nobodyDeleted)).toEqual([
      expect.objectContaining({ isEdit: true }),
    ]);
  });

  it('should not notify when a pending testimonial is approved or deleted', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([pending('bruno', 10), pending('carla', 20)], nobodyDeleted);
    expect(tracker.next([pending('carla', 20)], nobodyDeleted)).toEqual([]);
  });

  it('should list several arrivals oldest first, so the newest is the last', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    const events = tracker.next(
      [pending('carla', 50), pending('bruno', 40)],
      nobodyDeleted,
    );
    expect(events.map(event => event.authorUid)).toEqual(['bruno', 'carla']);
  });

  it('should flag an author with a known deletion marker', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    expect(
      tracker.next([pending('bruno', 20)], uid => uid === 'bruno'),
    ).toEqual([expect.objectContaining({ isAuthorDeleted: true })]);
  });

  it('should take the next list as the base again after a failure', () => {
    const tracker = createTestimonialNoticeTracker('me');
    tracker.next([], nobodyDeleted);
    tracker.next(undefined, nobodyDeleted);
    expect(tracker.next([pending('bruno', 20)], nobodyDeleted)).toEqual([]);
  });
});
