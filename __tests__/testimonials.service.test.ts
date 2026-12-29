// Depoimentos no banco (STEP-SOC-03): leituras A33, W35, W36 e W37.
import { TimeoutError } from '../src/lib/timeout';
import {
  parseApproved,
  parsePending,
  parseTestimonialList,
} from '../src/modules/social/testimonials.schema';
import {
  approveTestimonial,
  deleteTestimonial,
  readPendingTestimonial,
  subscribeApprovedTestimonials,
  subscribeMyTestimonial,
  subscribePendingTestimonials,
  writeTestimonial,
} from '../src/modules/social/testimonials.service';

type Target = { path: string };
type Snapshot = { val: () => unknown };

const mockUpdate = jest.fn((_target: Target, _changes: unknown): Promise<void> => Promise.resolve());
const mockStored = new Map<string, unknown>();
const mockListeners: { target: Target; onData: (snapshot: Snapshot) => void }[] = [];
const mockUnsubscribe = jest.fn();

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => ({ path }),
  serverTimestamp: () => 'TS',
  update: (target: Target, changes: unknown) => mockUpdate(target, changes),
  get: (target: Target) => Promise.resolve({ val: () => mockStored.get(target.path) ?? null }),
  onValue: (target: Target, onData: (snapshot: Snapshot) => void) => {
    mockListeners.push({ target, onData });
    return mockUnsubscribe;
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

const storedPending = { authorName: 'Bruno', text: 'oi', createdAt: 1, updatedAt: 2 };
const storedApproved = { ...storedPending, approvedAt: 3 };

const emit = (path: string, value: unknown) =>
  mockListeners
    .filter(listener => listener.target.path === path)
    .forEach(listener => listener.onData({ val: () => value }));

beforeEach(() => {
  mockUpdate.mockClear();
  mockUnsubscribe.mockClear();
  mockStored.clear();
  mockListeners.length = 0;
  jest.useRealTimers();
});

describe('testimonials.schema', () => {
  it('should parse a pending testimonial with the author from the key and wasApproved as a boolean', () => {
    expect(parsePending('bruno', storedPending)).toEqual({
      authorUid: 'bruno',
      ...storedPending,
      wasApproved: false,
    });
    expect(parsePending('bruno', { ...storedPending, wasApproved: true })?.wasApproved).toBe(true);
  });

  it('should drop records out of the format', () => {
    expect(parsePending('bruno', { text: 'oi' })).toBeNull();
    expect(parseApproved('bruno', storedPending)).toBeNull();
    expect(parseTestimonialList('nope', parsePending)).toEqual([]);
    expect(
      parseTestimonialList({ bruno: storedPending, carla: 42 }, parsePending).map(
        testimonial => testimonial.authorUid,
      ),
    ).toEqual(['bruno']);
  });
});

describe('subscriptions (A33)', () => {
  it('should deliver my pending testimonials from testimonialsPending/{owner}', () => {
    const onData = jest.fn();
    subscribePendingTestimonials('ana', onData, jest.fn());
    emit('testimonialsPending/ana', { bruno: storedPending });

    expect(onData).toHaveBeenCalledWith([expect.objectContaining({ authorUid: 'bruno' })]);
  });

  it('should deliver the approved testimonials of a profile', () => {
    const onData = jest.fn();
    subscribeApprovedTestimonials('ana', onData, jest.fn());
    emit('testimonialsApproved/ana', { bruno: storedApproved });

    expect(onData).toHaveBeenCalledWith([expect.objectContaining({ approvedAt: 3 })]);
  });

  it('should combine my pending and approved by id only after both arrive', () => {
    const onData = jest.fn();
    subscribeMyTestimonial('ana', 'bruno', onData, jest.fn());

    emit('testimonialsPending/ana/bruno', null);
    expect(onData).not.toHaveBeenCalled();
    emit('testimonialsApproved/ana/bruno', storedApproved);
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ state: 'approved' }),
    );
    emit('testimonialsPending/ana/bruno', storedPending);
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ state: 'pending' }),
    );
  });

  it('should stop both listeners on unsubscribe', () => {
    const unsubscribe = subscribeMyTestimonial('ana', 'bruno', jest.fn(), jest.fn());
    unsubscribe();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(2);
  });
});

describe('writeTestimonial (W35)', () => {
  it('should read the current state and write a new one in one update', async () => {
    await writeTestimonial({
      authorUid: 'bruno',
      authorName: 'Bruno',
      ownerUid: 'ana',
      text: 'oi',
    });

    expect(mockUpdate).toHaveBeenCalledWith(
      { path: '' },
      {
        'testimonialsPending/ana/bruno': {
          authorName: 'Bruno',
          text: 'oi',
          createdAt: 'TS',
          updatedAt: 'TS',
        },
        'socialOut/bruno/testimonials/ana': true,
      },
    );
  });

  it('should move my approved testimonial back to pending when I edit it', async () => {
    mockStored.set('testimonialsApproved/ana/bruno', storedApproved);

    await writeTestimonial({
      authorUid: 'bruno',
      authorName: 'Bruno',
      ownerUid: 'ana',
      text: 'novo',
    });

    expect(mockUpdate.mock.calls[0]?.[1]).toMatchObject({
      'testimonialsApproved/ana/bruno': null,
      'testimonialsPending/ana/bruno': { createdAt: 1, wasApproved: true },
    });
  });

  it('should reject with TimeoutError after 15 s', async () => {
    jest.useFakeTimers();
    mockUpdate.mockReturnValueOnce(new Promise(() => undefined));
    const writing = writeTestimonial({
      authorUid: 'bruno',
      authorName: 'Bruno',
      ownerUid: 'ana',
      text: 'oi',
    });
    // A leitura antes do W35 vem primeiro: o prazo começa depois dela.
    const outcome = writing.catch((error: unknown) => error);
    await jest.advanceTimersByTimeAsync(15000);
    expect(await outcome).toBeInstanceOf(TimeoutError);
  });
});

describe('approve, read and delete', () => {
  it('should approve with W36', async () => {
    await approveTestimonial('ana', {
      authorUid: 'bruno',
      ...storedPending,
      wasApproved: false,
    });

    expect(mockUpdate.mock.calls[0]?.[1]).toEqual({
      'testimonialsApproved/ana/bruno': { ...storedPending, approvedAt: 'TS' },
      'testimonialsPending/ana/bruno': null,
    });
  });

  it('should read the current pending testimonial by id', async () => {
    mockStored.set('testimonialsPending/ana/bruno', storedPending);
    await expect(readPendingTestimonial('ana', 'bruno')).resolves.toMatchObject({
      authorUid: 'bruno',
      text: 'oi',
    });
    await expect(readPendingTestimonial('ana', 'carla')).resolves.toBeNull();
  });

  it('should delete with W37', async () => {
    await deleteTestimonial({ myUid: 'bruno', ownerUid: 'ana', authorUid: 'bruno' });

    expect(mockUpdate.mock.calls[0]?.[1]).toEqual({
      'testimonialsPending/ana/bruno': null,
      'testimonialsApproved/ana/bruno': null,
      'socialOut/bruno/testimonials/ana': null,
    });
  });
});
