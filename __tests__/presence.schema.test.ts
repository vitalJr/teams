import {
  parsePresence,
  parsePrivacySettings,
} from '../src/modules/presence/presence.schema';

describe('parsePresence', () => {
  it('should be online with at least one connection', () => {
    expect(
      parsePresence({ connections: { '-Nx1aB': true }, lastSeenAt: 10 }),
    ).toEqual({ isOnline: true, lastSeenAt: 10 });
  });

  it('should be offline with the last seen time when there is no connection', () => {
    expect(parsePresence({ lastSeenAt: 10 })).toEqual({
      isOnline: false,
      lastSeenAt: 10,
    });
  });

  it('should be online on a second device even without a last seen time', () => {
    expect(parsePresence({ connections: { a: true, b: true } })).toEqual({
      isOnline: true,
      lastSeenAt: null,
    });
  });

  it('should return null for a missing node', () => {
    expect(parsePresence(null)).toBeNull();
  });

  it('should return null for an invalid node', () => {
    expect(parsePresence({ lastSeenAt: 'ontem' })).toBeNull();
    expect(parsePresence({ connections: { 'bad key!': true } })).toBeNull();
  });
});

describe('parsePrivacySettings', () => {
  it('should read saved settings', () => {
    expect(
      parsePrivacySettings({
        showPresence: false,
        showReadReceipts: true,
        updatedAt: 5,
      }),
    ).toEqual({ showPresence: false, showReadReceipts: true, updatedAt: 5 });
  });

  it('should treat a missing node as everything on', () => {
    expect(parsePrivacySettings(null)).toEqual({
      showPresence: true,
      showReadReceipts: true,
      updatedAt: null,
    });
  });

  it('should treat an invalid node as everything on', () => {
    expect(parsePrivacySettings({ showPresence: 'no' })).toEqual({
      showPresence: true,
      showReadReceipts: true,
      updatedAt: null,
    });
  });
});
