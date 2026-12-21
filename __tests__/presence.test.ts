import {
  canWatchPresence,
  DEFAULT_PRIVACY_SETTINGS,
  formatLastSeen,
  presenceSubtitle,
} from '../src/lib/presence';

// Sexta-feira, 20/11/2026, 18:00 no fuso do aparelho.
const NOW = new Date(2026, 10, 20, 18, 0).getTime();
const at = (day: number, hours: number, minutes: number, month = 10) =>
  new Date(2026, month, day, hours, minutes).getTime();

const SHOWING = { ...DEFAULT_PRIVACY_SETTINGS, showPresence: true };
const HIDING = { ...DEFAULT_PRIVACY_SETTINGS, showPresence: false };

describe('formatLastSeen', () => {
  it('should say "hoje" for a time earlier today', () => {
    expect(formatLastSeen(at(20, 14, 5), NOW)).toBe(
      'visto por último hoje às 14:05',
    );
  });

  it('should say "hoje" right after midnight', () => {
    expect(formatLastSeen(at(20, 0, 1), NOW)).toBe(
      'visto por último hoje às 00:01',
    );
  });

  it('should say "ontem" for the previous calendar day', () => {
    expect(formatLastSeen(at(19, 23, 59), NOW)).toBe(
      'visto por último ontem às 23:59',
    );
  });

  it('should use the weekday from 2 to 6 days ago', () => {
    expect(formatLastSeen(at(17, 9, 30), NOW)).toBe(
      'visto por último terça às 09:30',
    );
    expect(formatLastSeen(at(14, 8, 0), NOW)).toBe(
      'visto por último sábado às 08:00',
    );
  });

  it('should use the full date from 7 days ago', () => {
    expect(formatLastSeen(at(13, 21, 0), NOW)).toBe(
      'visto por último em 13/11/2026 às 21:00',
    );
    expect(formatLastSeen(at(5, 14, 5), NOW)).toBe(
      'visto por último em 05/11/2026 às 14:05',
    );
  });

  it('should keep the year for a date in another year', () => {
    expect(formatLastSeen(new Date(2025, 11, 31, 7, 3).getTime(), NOW)).toBe(
      'visto por último em 31/12/2025 às 07:03',
    );
  });

  it('should treat a time ahead of the device clock as today', () => {
    expect(formatLastSeen(at(20, 18, 2), NOW)).toBe(
      'visto por último hoje às 18:02',
    );
  });
});

describe('presenceSubtitle', () => {
  it('should say "online" when the contact has a connection', () => {
    expect(
      presenceSubtitle({
        presence: { isOnline: true, lastSeenAt: at(20, 9, 0) },
        isOffline: false,
        now: NOW,
      }),
    ).toBe('online');
  });

  it('should show the last seen time when the contact is offline', () => {
    expect(
      presenceSubtitle({
        presence: { isOnline: false, lastSeenAt: at(20, 14, 5) },
        isOffline: false,
        now: NOW,
      }),
    ).toBe('visto por último hoje às 14:05');
  });

  it('should show nothing without presence', () => {
    expect(
      presenceSubtitle({ presence: null, isOffline: false, now: NOW }),
    ).toBeNull();
  });

  it('should show nothing while I am offline', () => {
    expect(
      presenceSubtitle({
        presence: { isOnline: true, lastSeenAt: null },
        isOffline: true,
        now: NOW,
      }),
    ).toBeNull();
  });

  it('should show nothing when offline without a last seen time', () => {
    expect(
      presenceSubtitle({
        presence: { isOnline: false, lastSeenAt: null },
        isOffline: false,
        now: NOW,
      }),
    ).toBeNull();
  });
});

describe('canWatchPresence', () => {
  it('should watch when the chat is open and both show presence', () => {
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: SHOWING,
        theirSettings: SHOWING,
      }),
    ).toBe(true);
  });

  it('should not watch when I turned presence off (reciprocal rule)', () => {
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: HIDING,
        theirSettings: SHOWING,
      }),
    ).toBe(false);
  });

  it('should not watch when the contact turned presence off', () => {
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: SHOWING,
        theirSettings: HIDING,
      }),
    ).toBe(false);
  });

  it('should not watch when both turned presence off', () => {
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: HIDING,
        theirSettings: HIDING,
      }),
    ).toBe(false);
  });

  it('should not watch while a preference is loading or failed', () => {
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: null,
        theirSettings: SHOWING,
      }),
    ).toBe(false);
    expect(
      canWatchPresence({
        isChatOpen: true,
        mySettings: SHOWING,
        theirSettings: null,
      }),
    ).toBe(false);
  });

  it('should not watch a read-only, blocked or non-contact chat', () => {
    expect(
      canWatchPresence({
        isChatOpen: false,
        mySettings: SHOWING,
        theirSettings: SHOWING,
      }),
    ).toBe(false);
  });
});
