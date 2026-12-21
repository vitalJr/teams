import { createNoticeSlot } from '../src/lib/notice-slot';
import {
  createQuietPeriod,
  RESUME_QUIET_MS,
} from '../src/modules/notices/quiet-period';

const NOTICE_MS = 4000;

describe('createNoticeSlot (S-PSH-2, D35)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('should start leaving after 4 s', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);

    jest.advanceTimersByTime(NOTICE_MS - 1);
    expect(slot.getSnapshot()?.leaving).toBeNull();

    jest.advanceTimersByTime(1);
    expect(slot.getSnapshot()?.leaving).toBe('timeout');
  });

  it('should replace the notice shown less than 4 s ago and restart the time, without stacking', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);
    jest.advanceTimersByTime(3000);

    slot.show('Ana: Tudo bem?', NOTICE_MS);
    jest.advanceTimersByTime(3999);

    expect(slot.getSnapshot()).toEqual({
      key: 2,
      content: 'Ana: Tudo bem?',
      leaving: null,
    });
    jest.advanceTimersByTime(1);
    expect(slot.getSnapshot()?.leaving).toBe('timeout');
  });

  it('should bring a leaving notice back when a new one arrives', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);
    jest.advanceTimersByTime(NOTICE_MS);

    slot.show('Bia: Olá', NOTICE_MS);

    expect(slot.getSnapshot()?.leaving).toBeNull();
  });

  it('should ignore the end of the exit animation of a replaced notice', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);
    slot.leave('swipe');
    slot.show('Bia: Olá', NOTICE_MS);

    slot.remove(1);

    expect(slot.getSnapshot()?.content).toBe('Bia: Olá');
  });

  it('should remove the notice when its exit animation ends', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);
    slot.leave('tap');

    slot.remove(1);

    expect(slot.getSnapshot()).toBeNull();
  });

  it('should pause while the finger is on the card and count only what was left', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS);
    jest.advanceTimersByTime(1000);

    slot.pause();
    jest.advanceTimersByTime(10000);
    expect(slot.getSnapshot()?.leaving).toBeNull();

    slot.resume();
    jest.advanceTimersByTime(2999);
    expect(slot.getSnapshot()?.leaving).toBeNull();
    jest.advanceTimersByTime(1);
    expect(slot.getSnapshot()?.leaving).toBe('timeout');
  });

  it('should last 8 s when shown with the screen reader duration', () => {
    const slot = createNoticeSlot<string>();
    slot.show('Ana: Oi', NOTICE_MS * 2);

    jest.advanceTimersByTime(7999);

    expect(slot.getSnapshot()?.leaving).toBeNull();
  });

  it('should tell subscribers about every change', () => {
    const slot = createNoticeSlot<string>();
    const listener = jest.fn();
    const unsubscribe = slot.subscribe(listener);

    slot.show('Ana: Oi', NOTICE_MS);
    slot.leave('swipe');
    unsubscribe();
    slot.remove(1);

    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('createQuietPeriod (FR-PSH-003, BR-PSH-006)', () => {
  let now = 0;
  const clock = () => now;

  beforeEach(() => {
    now = 0;
  });

  it('should not be quiet while the app is open and connected', () => {
    expect(createQuietPeriod(RESUME_QUIET_MS, clock).isQuiet()).toBe(false);
  });

  it('should be quiet while the app is in the background', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);

    quietPeriod.setActive(false);

    expect(quietPeriod.isQuiet()).toBe(true);
  });

  it('should stay quiet right after coming back from the background', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);
    quietPeriod.setActive(false);

    quietPeriod.setActive(true);
    now = RESUME_QUIET_MS - 1;

    expect(quietPeriod.isQuiet()).toBe(true);
  });

  it('should be quiet while offline', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);

    quietPeriod.setConnected(false);

    expect(quietPeriod.isQuiet()).toBe(true);
  });

  it('should ignore what arrives right when the connection comes back', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);
    quietPeriod.setConnected(false);
    now = 60000;

    quietPeriod.setConnected(true);
    now += 500;

    expect(quietPeriod.isQuiet()).toBe(true);
  });

  it('should show events again once the connection has been back for a while', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);
    quietPeriod.setConnected(false);
    quietPeriod.setConnected(true);

    now = RESUME_QUIET_MS;

    expect(quietPeriod.isQuiet()).toBe(false);
  });

  it('should stay quiet while still in the background even if the connection comes back', () => {
    const quietPeriod = createQuietPeriod(RESUME_QUIET_MS, clock);
    quietPeriod.setActive(false);
    quietPeriod.setConnected(false);

    quietPeriod.setConnected(true);
    now = RESUME_QUIET_MS * 10;

    expect(quietPeriod.isQuiet()).toBe(true);
  });
});
