// Visitantes recentes (STEP-SOC-08, FR-SOC-014, BR-SOC-010, W44–W47, A42):
// regras puras das gravações, da lista e dos textos.
import {
  buildMadeVisitsCleanup,
  buildShareVisitsWrite,
  buildStopSharingWrite,
  buildVisitorsCleanup,
  buildVisitWrite,
  formatVisitDate,
  isVisitDue,
  privacyFooterWithVisits,
  staleVisitorUids,
  VISIT_INTERVAL_MS,
  VISIT_RETENTION_MS,
  visibleVisitors,
  type Visit,
} from '../src/lib/visits';
import {
  parseShareVisits,
  parseVisitedOwnerUids,
  parseVisits,
} from '../src/modules/social/visits.schema';

const TIMESTAMP = { '.sv': 'timestamp' };
const NOW = new Date(2026, 11, 30, 12, 0).getTime();
const DAY = 24 * 3600000;

describe('isVisitDue (1 per hour, BR-SOC-010)', () => {
  it('should record the first visit', () => {
    expect(isVisitDue(null, NOW)).toBe(true);
  });

  it('should not record again within the hour (the time stays the first one)', () => {
    expect(isVisitDue(NOW - 40 * 60000, NOW)).toBe(false);
    expect(isVisitDue(NOW - VISIT_INTERVAL_MS + 1, NOW)).toBe(false);
  });

  it('should record again after exactly 1 hour', () => {
    expect(isVisitDue(NOW - VISIT_INTERVAL_MS, NOW)).toBe(true);
  });
});

describe('W44, W45 and W46', () => {
  it('should write my visit and its socialOut entry together (W44)', () => {
    expect(buildVisitWrite({ visitorUid: 'bob', ownerUid: 'alice', timestamp: TIMESTAMP })).toEqual({
      'visits/alice/bob': { visitedAt: TIMESTAMP },
      'socialOut/bob/visits/alice': true,
    });
  });

  it('should turn sharing on with the server time (W45)', () => {
    expect(buildShareVisitsWrite('bob', TIMESTAMP)).toEqual({
      'visitSettings/bob': { shareVisits: true, updatedAt: TIMESTAMP },
    });
  });

  it('should turn sharing off deleting my visitors and every visit I made (W46)', () => {
    expect(
      buildStopSharingWrite({ myUid: 'bob', visitedOwnerUids: ['alice', 'carol'], timestamp: TIMESTAMP }),
    ).toEqual({
      'visitSettings/bob': { shareVisits: false, updatedAt: TIMESTAMP },
      'visits/bob': null,
      'visits/alice/bob': null,
      'socialOut/bob/visits/alice': null,
      'visits/carol/bob': null,
      'socialOut/bob/visits/carol': null,
    });
  });

  it('should never write a path inside visits/me when turning off', () => {
    const changes = buildStopSharingWrite({ myUid: 'bob', visitedOwnerUids: ['bob'], timestamp: TIMESTAMP });
    expect(changes).not.toHaveProperty('visits/bob/bob');
  });
});

describe('visibleVisitors (A42)', () => {
  const contacts = new Set(['ana', 'bruno', 'carla']);

  it('should show contacts’ visits newest first', () => {
    const visits: Visit[] = [
      { visitorUid: 'ana', visitedAt: NOW - 2 * DAY },
      { visitorUid: 'bruno', visitedAt: NOW - 60000 },
    ];
    expect(visibleVisitors(visits, NOW, contacts).map(visit => visit.visitorUid)).toEqual(['bruno', 'ana']);
  });

  it('should hide visits older than 30 days', () => {
    const visits: Visit[] = [{ visitorUid: 'ana', visitedAt: NOW - VISIT_RETENTION_MS }];
    expect(visibleVisitors(visits, NOW, contacts)).toEqual([]);
  });

  it('should hide visits of former contacts, blocked and deleted accounts', () => {
    const visits: Visit[] = [{ visitorUid: 'eve', visitedAt: NOW - 60000 }];
    expect(visibleVisitors(visits, NOW, contacts)).toEqual([]);
  });

  it('should show at most 20 visits', () => {
    const manyContacts = new Set(Array.from({ length: 25 }, (_unused, index) => `u${index}`));
    const visits = [...manyContacts].map((visitorUid, index) => ({ visitorUid, visitedAt: NOW - index * 60000 }));
    expect(visibleVisitors(visits, NOW, manyContacts)).toHaveLength(20);
  });
});

describe('W47 clean-up', () => {
  const visits: Visit[] = [
    { visitorUid: 'ana', visitedAt: NOW - 31 * DAY },
    { visitorUid: 'bruno', visitedAt: NOW - DAY },
    { visitorUid: 'eve', visitedAt: NOW - DAY },
  ];

  it('should pick only old visits while the contacts are not read yet', () => {
    expect(staleVisitorUids(visits, NOW, null)).toEqual(['ana']);
  });

  it('should also pick visits of non contacts once the contacts are read', () => {
    expect(staleVisitorUids(visits, NOW, new Set(['ana', 'bruno']))).toEqual(['ana', 'eve']);
  });

  it('should delete the picked visits from my list in one operation', () => {
    expect(buildVisitorsCleanup('me', ['ana', 'eve'])).toEqual({
      'visits/me/ana': null,
      'visits/me/eve': null,
    });
  });

  it('should delete my old visits with their entries and drop entries of missing visits', () => {
    expect(
      buildMadeVisitsCleanup(
        'me',
        [
          { ownerUid: 'ana', visitedAt: NOW - 31 * DAY },
          { ownerUid: 'bruno', visitedAt: NOW - DAY },
          { ownerUid: 'carla', visitedAt: null },
        ],
        NOW,
      ),
    ).toEqual({
      'visits/ana/me': null,
      'socialOut/me/visits/ana': null,
      'socialOut/me/visits/carla': null,
    });
  });
});

describe('texts', () => {
  it('should show today and yesterday with the time', () => {
    expect(formatVisitDate(new Date(2026, 11, 30, 8, 15).getTime(), NOW)).toBe('Hoje, 08:15');
    expect(formatVisitDate(new Date(2026, 11, 29, 19, 2).getTime(), NOW)).toBe('Ontem, 19:02');
  });

  it('should show older days with the date and the time', () => {
    expect(formatVisitDate(new Date(2026, 11, 24, 14, 40).getTime(), NOW)).toBe('24 de dez., 14:40');
  });

  it('should add the 30 days note to the Privacy footer', () => {
    expect(privacyFooterWithVisits('Se você desligar, também não verá essas informações dos seus contatos.')).toBe(
      'Se você desligar, também não verá essas informações dos seus contatos. As visitas ficam guardadas por 30 dias.',
    );
  });
});

describe('visits schema', () => {
  it('should treat a missing or invalid setting as off (opt-in)', () => {
    expect(parseShareVisits(null)).toBe(false);
    expect(parseShareVisits({ shareVisits: 'yes', updatedAt: 1 })).toBe(false);
    expect(parseShareVisits({ shareVisits: true, updatedAt: 1 })).toBe(true);
  });

  it('should read the visits list and skip invalid items', () => {
    expect(parseVisits({ ana: { visitedAt: 5 }, bad: { visitedAt: 'x' } })).toEqual([
      { visitorUid: 'ana', visitedAt: 5 },
    ]);
  });

  it('should read the profiles I visited', () => {
    expect(parseVisitedOwnerUids({ ana: true, bad: 'x' })).toEqual(['ana']);
    expect(parseVisitedOwnerUids(null)).toEqual([]);
  });
});
