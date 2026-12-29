// Recados (STEP-SOC-02, FR-SOC-003, FR-SOC-004, BR-SOC-003): regras puras.
import {
  arrivedScrapIds,
  buildScrapDeletion,
  buildScrapWrite,
  canDeleteScrap,
  canSendScrap,
  compareScrapsNewestFirst,
  isWithinScrapInterval,
  newestCreatedAt,
  newScrapAnnouncement,
  newScrapsPillText,
  scrapAccessibilityLabel,
  scrapAuthorDisplay,
  scrapCounterText,
  scrapPlaceholder,
  scrapsTitle,
  unseenArrivedIds,
  visibleScraps,
  type Scrap,
} from '../src/lib/scraps';

const scrap = (id: string, createdAt: number, authorUid = 'bruno'): Scrap => ({
  id,
  authorUid,
  authorName: 'Bruno',
  text: 'oi',
  createdAt,
});

const NO_IDS: ReadonlySet<string> = new Set();

describe('buildScrapWrite (W33)', () => {
  it('should write the scrap, the "I wrote" entry and the interval mark together', () => {
    expect(
      buildScrapWrite({
        authorUid: 'bruno',
        authorName: 'Bruno',
        ownerUid: 'ana',
        scrapId: 's1',
        text: '  Feliz aniversário!  ',
        timestamp: { '.sv': 'timestamp' },
      }),
    ).toEqual({
      'scraps/ana/s1': {
        authorUid: 'bruno',
        authorName: 'Bruno',
        text: 'Feliz aniversário!',
        createdAt: { '.sv': 'timestamp' },
      },
      'socialOut/bruno/scraps/s1': { ownerUid: 'ana' },
      'socialRate/bruno/scrap': { at: { '.sv': 'timestamp' }, id: 's1' },
    });
  });
});

describe('buildScrapDeletion (W34)', () => {
  it('should delete only the scrap when the owner deletes it', () => {
    expect(
      buildScrapDeletion({ myUid: 'ana', ownerUid: 'ana', authorUid: 'bruno', scrapId: 's1' }),
    ).toEqual({ 'scraps/ana/s1': null });
  });

  it('should also delete my "I wrote" entry when I am the author', () => {
    expect(
      buildScrapDeletion({ myUid: 'bruno', ownerUid: 'ana', authorUid: 'bruno', scrapId: 's1' }),
    ).toEqual({ 'scraps/ana/s1': null, 'socialOut/bruno/scraps/s1': null });
  });
});

describe('canDeleteScrap (FR-SOC-004)', () => {
  it('should let the owner of the profile delete any scrap', () => {
    expect(canDeleteScrap({ authorUid: 'carlos' }, 'ana', 'ana')).toBe(true);
  });

  it('should let the author delete their own scrap', () => {
    expect(canDeleteScrap({ authorUid: 'bruno' }, 'ana', 'bruno')).toBe(true);
  });

  it('should not let a third person delete it', () => {
    expect(canDeleteScrap({ authorUid: 'carlos' }, 'ana', 'bruno')).toBe(false);
  });
});

describe('canSendScrap', () => {
  it('should disable "Enviar" for empty or blank text', () => {
    expect(canSendScrap('')).toBe(false);
    expect(canSendScrap('   \n ')).toBe(false);
  });

  it('should enable "Enviar" with any visible character', () => {
    expect(canSendScrap(' oi ')).toBe(true);
  });
});

describe('scrapCounterText', () => {
  it('should hide the counter below 90% of the limit', () => {
    expect(scrapCounterText('a'.repeat(449))).toBeNull();
  });

  it('should show "n/500" from 90% of the limit', () => {
    expect(scrapCounterText('a'.repeat(450))).toBe('450/500');
    expect(scrapCounterText('a'.repeat(500))).toBe('500/500');
  });
});

describe('isWithinScrapInterval (BR-SOC-003)', () => {
  it('should be inside the interval before 10 s', () => {
    expect(isWithinScrapInterval(1000, 10999)).toBe(true);
  });

  it('should be outside the interval from 10 s on', () => {
    expect(isWithinScrapInterval(1000, 11000)).toBe(false);
  });

  it('should be outside the interval when I never sent one', () => {
    expect(isWithinScrapInterval(null, 5)).toBe(false);
  });
});

describe('compareScrapsNewestFirst', () => {
  it('should put the newest first and break ties by id', () => {
    const sorted = [scrap('a', 1), scrap('c', 2), scrap('b', 2)].sort(
      compareScrapsNewestFirst,
    );
    expect(sorted.map(item => item.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('visibleScraps', () => {
  it('should merge the live page with older pages without repeating, newest first', () => {
    const result = visibleScraps({
      livePage: [scrap('s3', 3), scrap('s2', 2)],
      olderPages: [scrap('s2', 2), scrap('s1', 1)],
      removedIds: NO_IDS,
      hiddenAuthorIds: NO_IDS,
    });
    expect(result.map(item => item.id)).toEqual(['s3', 's2', 's1']);
  });

  it('should leave out scraps I deleted on this screen', () => {
    const result = visibleScraps({
      livePage: [],
      olderPages: [scrap('s2', 2), scrap('s1', 1)],
      removedIds: new Set(['s1']),
      hiddenAuthorIds: NO_IDS,
    });
    expect(result.map(item => item.id)).toEqual(['s2']);
  });

  it('should leave out scraps of blocked or deleted authors (BR-SOC-012)', () => {
    const result = visibleScraps({
      livePage: [scrap('s2', 2, 'blocked'), scrap('s1', 1, 'bruno')],
      olderPages: [],
      removedIds: NO_IDS,
      hiddenAuthorIds: new Set(['blocked']),
    });
    expect(result.map(item => item.id)).toEqual(['s1']);
  });
});

describe('arrivedScrapIds and newestCreatedAt (BR-SOC-013)', () => {
  it('should mark nothing before the first load', () => {
    expect(arrivedScrapIds([scrap('s1', 5)], null).size).toBe(0);
  });

  it('should mark only scraps newer than the newest of the first load', () => {
    const arrived = arrivedScrapIds([scrap('s3', 30), scrap('s2', 20)], 20);
    expect([...arrived]).toEqual(['s3']);
  });

  it('should find the newest creation time, or null for an empty page', () => {
    expect(newestCreatedAt([scrap('s1', 10), scrap('s2', 30)])).toBe(30);
    expect(newestCreatedAt([])).toBeNull();
  });

  it('should list the arrived scraps not seen yet', () => {
    expect(unseenArrivedIds(new Set(['s1', 's2']), new Set(['s1']))).toEqual(['s2']);
  });
});

describe('scrapAuthorDisplay (FR-SOC-004, 8A)', () => {
  const people = new Map([
    ['ana', { name: 'Ana Nova', photo: 'data:image/jpeg;base64,A' }],
    ['me', { name: 'Eu Público' }],
  ]);
  const context = { myUid: 'me', contactIds: new Set(['ana']), people };

  it('should show a contact with the public name and photo, opening the profile', () => {
    expect(scrapAuthorDisplay({ authorUid: 'ana', authorName: 'Ana' }, context)).toEqual({
      name: 'Ana Nova',
      photo: 'data:image/jpeg;base64,A',
      isContact: true,
    });
  });

  it('should show a non-contact with the copied name, initials and no link', () => {
    expect(scrapAuthorDisplay({ authorUid: 'carlos', authorName: 'Carlos' }, context)).toEqual({
      name: 'Carlos',
      isContact: false,
    });
  });

  it('should show me with my public name and no link', () => {
    expect(scrapAuthorDisplay({ authorUid: 'me', authorName: 'Eu' }, context)).toEqual({
      name: 'Eu Público',
      photo: undefined,
      isContact: false,
    });
  });

  it('should keep the copied name of a contact while the public profile has not arrived', () => {
    expect(
      scrapAuthorDisplay(
        { authorUid: 'ana', authorName: 'Ana' },
        { ...context, people: new Map() },
      ).name,
    ).toBe('Ana');
  });
});

describe('texts', () => {
  it('should build the titles, placeholder, pill, announcement and spoken label', () => {
    expect(scrapsTitle('Ana')).toBe('Recados de Ana');
    expect(scrapPlaceholder('Ana')).toBe('Escreva um recado para Ana…');
    expect(newScrapsPillText(1)).toBe('1 novo recado');
    expect(newScrapsPillText(3)).toBe('3 novos recados');
    expect(newScrapAnnouncement('Bruno')).toBe('Novo recado de Bruno');
    expect(scrapAccessibilityLabel('Bruno', 'Hoje, 10:12', 'oi')).toBe(
      'Recado de Bruno, Hoje, 10:12: oi',
    );
  });
});
