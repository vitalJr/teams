// Menções (STEP-MEN-01): detecção do "@", filtro, escolha, quebra ao editar,
// mapa a gravar (19 e um por pessoa), trechos do balão e candidatos
// (FR-MEN-001, 002, 004; BR-MEN-001 a 005, 008).
import {
  activeMentionQuery,
  applyMentionChoice,
  clearMentionMark,
  draftMentionsFrom,
  draftParts,
  filterMentionCandidates,
  hasMentionMark,
  isSuggestionListOpen,
  keepMentionsOf,
  lastMessageMentionsMe,
  sameMentions,
  MAX_MENTIONS,
  mentionCandidates,
  mentionParts,
  mentionsMe,
  mentionsToSave,
  shiftMentions,
  withMentionSuffix,
  type DraftMention,
  type MentionCandidate,
} from '../src/lib/mentions';

const ANA: MentionCandidate = { uid: 'ana', name: 'Ana' };
const BRUNO: MentionCandidate = { uid: 'bruno', name: 'Bruno Lima' };
const JOSE: MentionCandidate = { uid: 'jose', name: 'José' };
const NOBODY_BLOCKED = () => false;

describe('activeMentionQuery (BR-MEN-003)', () => {
  it('should open at the start of the text', () => {
    expect(activeMentionQuery('@', 1, [])).toEqual({ start: 0, end: 1, text: '' });
  });

  it('should open after a space', () => {
    expect(activeMentionQuery('oi @br', 6, [])).toEqual({ start: 3, end: 6, text: 'br' });
  });

  it('should open after a line break', () => {
    expect(activeMentionQuery('oi\n@a', 5, [])?.text).toBe('a');
  });

  it('should not open when "@" is glued to a letter (email@exemplo)', () => {
    expect(activeMentionQuery('email@exemplo', 13, [])).toBeNull();
  });

  it('should not open without "@" or with the cursor at the start', () => {
    expect(activeMentionQuery('oi', 2, [])).toBeNull();
    expect(activeMentionQuery('@ana', 0, [])).toBeNull();
  });

  it('should not open when a line break comes after the "@"', () => {
    expect(activeMentionQuery('@ana\noi', 7, [])).toBeNull();
  });

  it('should use the text only up to the cursor', () => {
    expect(activeMentionQuery('@bru tudo', 4, [])?.text).toBe('bru');
  });

  it('should not reopen right after a chosen mention', () => {
    const mentions = [{ uid: 'ana', name: 'Ana', start: 0 }];

    expect(activeMentionQuery('@Ana ', 5, mentions)).toBeNull();
  });
});

describe('filterMentionCandidates (BR-SRC-001)', () => {
  it('should match the start of any word, ignoring case', () => {
    expect(filterMentionCandidates([ANA, BRUNO], 'LI')).toEqual([BRUNO]);
  });

  it('should match without accents', () => {
    expect(filterMentionCandidates([ANA, JOSE], 'jose')).toEqual([JOSE]);
    expect(filterMentionCandidates([ANA, JOSE], 'josé')).toEqual([JOSE]);
  });

  it('should keep the letters "@br" only for Bruno', () => {
    expect(filterMentionCandidates([ANA, BRUNO], 'br')).toEqual([BRUNO]);
  });

  it('should list everyone in pt-BR alphabetical order with an empty query', () => {
    expect(filterMentionCandidates([JOSE, BRUNO, ANA], '')).toEqual([ANA, BRUNO, JOSE]);
  });

  it('should not match letters in the middle of a word', () => {
    expect(filterMentionCandidates([BRUNO], 'runo')).toEqual([]);
  });
});

describe('isSuggestionListOpen', () => {
  it('should stay open with no results while there is no space ("Ninguém para mencionar")', () => {
    expect(isSuggestionListOpen({ start: 0, end: 3, text: 'xy' }, 0)).toBe(true);
  });

  it('should close on a space after a filter without results', () => {
    expect(isSuggestionListOpen({ start: 0, end: 4, text: 'xy ' }, 0)).toBe(false);
  });

  it('should stay open with a space while a name still matches', () => {
    expect(isSuggestionListOpen({ start: 0, end: 7, text: 'bruno l' }, 1)).toBe(true);
  });

  it('should be closed without a query', () => {
    expect(isSuggestionListOpen(null, 3)).toBe(false);
  });
});

describe('applyMentionChoice', () => {
  it('should replace "@br" with "@Bruno Lima " and put the cursor after the space', () => {
    const query = activeMentionQuery('oi @br', 6, []);
    const result = applyMentionChoice('oi @br', query!, BRUNO, [], 1000);

    expect(result).toEqual({
      text: 'oi @Bruno Lima ',
      cursor: 15,
      mentions: [{ uid: 'bruno', name: 'Bruno Lima', start: 3 }],
    });
  });

  it('should keep the text after the cursor and move earlier mentions untouched', () => {
    const earlier: DraftMention[] = [{ uid: 'ana', name: 'Ana', start: 0 }];
    const query = activeMentionQuery('@Ana @b tudo', 7, earlier);
    const result = applyMentionChoice('@Ana @b tudo', query!, BRUNO, earlier, 1000);

    expect(result?.text).toBe('@Ana @Bruno Lima  tudo');
    expect(result?.mentions).toEqual([
      { uid: 'ana', name: 'Ana', start: 0 },
      { uid: 'bruno', name: 'Bruno Lima', start: 5 },
    ]);
  });

  it('should refuse when the result would pass the 1000 limit', () => {
    const text = 'a'.repeat(995) + ' @b';
    const query = activeMentionQuery(text, text.length, []);

    expect(applyMentionChoice(text, query!, BRUNO, [], 1000)).toBeNull();
  });
});

describe('shiftMentions (BR-MEN-003: mudar o trecho desfaz a menção)', () => {
  const bruno: DraftMention = { uid: 'bruno', name: 'Bruno', start: 3 };

  it('should keep a mention when typing after it', () => {
    expect(shiftMentions('oi @Bruno ', 'oi @Bruno tudo', [bruno])).toEqual([bruno]);
  });

  it('should move a mention when typing before it', () => {
    expect(shiftMentions('oi @Bruno ', 'olá @Bruno ', [bruno])).toEqual([
      { ...bruno, start: 4 },
    ]);
  });

  it('should undo the mention when a letter of it is deleted', () => {
    expect(shiftMentions('oi @Bruno ', 'oi @Brun ', [bruno])).toEqual([]);
  });

  it('should undo the mention when a letter is typed inside it', () => {
    expect(shiftMentions('oi @Bruno ', 'oi @Bruxno ', [bruno])).toEqual([]);
  });

  it('should undo the mention when its "@" is deleted', () => {
    expect(shiftMentions('oi @Bruno ', 'oi Bruno ', [bruno])).toEqual([]);
  });

  it('should keep the other mentions when one of them breaks', () => {
    const ana: DraftMention = { uid: 'ana', name: 'Ana', start: 0 };
    const second: DraftMention = { uid: 'bruno', name: 'Bruno', start: 5 };

    expect(shiftMentions('@Ana @Bruno', '@An @Bruno', [ana, second])).toEqual([
      { ...second, start: 4 },
    ]);
  });

  it('should undo every mention when the text is cleared', () => {
    expect(shiftMentions('oi @Bruno ', '', [bruno])).toEqual([]);
  });
});

describe('mentionsToSave (BR-MEN-004)', () => {
  it('should save uid → name as written', () => {
    const mentions = [{ uid: 'bruno', name: 'Bruno', start: 0 }];

    expect(mentionsToSave('@Bruno oi', mentions)).toEqual({ bruno: 'Bruno' });
  });

  it('should keep one entry per person when the name appears twice', () => {
    const mentions = [
      { uid: 'bruno', name: 'Bruno', start: 0 },
      { uid: 'bruno', name: 'Bruno', start: 7 },
    ];

    expect(mentionsToSave('@Bruno @Bruno', mentions)).toEqual({ bruno: 'Bruno' });
  });

  it('should save at most 19 people', () => {
    const people = Array.from({ length: 21 }, (_unused, personIndex) => `p${personIndex}`);
    const text = people.map(person => `@${person}`).join(' ');
    let position = 0;
    const mentions = people.map(person => {
      const mention = { uid: person, name: person, start: position };
      position += person.length + 2;
      return mention;
    });

    const saved = mentionsToSave(text, mentions);

    expect(Object.keys(saved ?? {})).toHaveLength(MAX_MENTIONS);
    expect(saved).not.toHaveProperty('p19');
  });

  it('should leave out mentions that are no longer in the text', () => {
    const mentions = [{ uid: 'bruno', name: 'Bruno', start: 0 }];

    expect(mentionsToSave('@Brun oi', mentions)).toBeNull();
  });

  it('should leave out who can no longer be mentioned (left or blocked)', () => {
    const mentions = [
      { uid: 'ana', name: 'Ana', start: 0 },
      { uid: 'carla', name: 'Carla', start: 5 },
    ];

    expect(mentionsToSave('@Ana @Carla', mentions, uid => uid !== 'carla')).toEqual({
      ana: 'Ana',
    });
  });

  it('should return null without mentions (typed "@Ana" by hand)', () => {
    expect(mentionsToSave('@Ana oi', [])).toBeNull();
  });
});

describe('keepMentionsOf', () => {
  it('should keep only the allowed uids', () => {
    expect(keepMentionsOf({ ana: 'Ana', bia: 'Bia' }, new Set(['bia']))).toEqual({ bia: 'Bia' });
  });

  it('should return undefined when none is left', () => {
    expect(keepMentionsOf({ ana: 'Ana' }, new Set())).toBeUndefined();
    expect(keepMentionsOf(undefined, new Set(['ana']))).toBeUndefined();
  });
});

describe('draftMentionsFrom (editar, FR-MEN-004)', () => {
  it('should find every occurrence of the written names in the text', () => {
    expect(draftMentionsFrom('@Ana e @Ana', { ana: 'Ana' })).toEqual([
      { uid: 'ana', name: 'Ana', start: 0 },
      { uid: 'ana', name: 'Ana', start: 7 },
    ]);
  });

  it('should ignore names no longer in the text (old app edited it)', () => {
    expect(draftMentionsFrom('oi', { ana: 'Ana' })).toEqual([]);
  });

  it('should return nothing for messages without mentions', () => {
    expect(draftMentionsFrom('@Ana', undefined)).toEqual([]);
  });

  it('should recompute the map from the final text after an edit', () => {
    const loaded = draftMentionsFrom('@Ana @Bruno oi', { ana: 'Ana', bruno: 'Bruno' });
    const edited = shiftMentions('@Ana @Bruno oi', '@Ana oi', loaded);

    expect(mentionsToSave('@Ana oi', edited)).toEqual({ ana: 'Ana' });
  });
});

describe('mentionParts (BR-MEN-005)', () => {
  const message = {
    text: '@Ana e @Bruno, revisem',
    senderUid: 'carla',
    mentions: { ana: 'Ana', bruno: 'Bruno' },
  };

  it('should highlight every mention and keep the plain text around them', () => {
    expect(mentionParts(message, 'dan', NOBODY_BLOCKED)).toEqual([
      { start: 0, text: '@Ana', kind: 'mention' },
      { start: 4, text: ' e ', kind: 'plain' },
      { start: 7, text: '@Bruno', kind: 'mention' },
      { start: 13, text: ', revisem', kind: 'plain' },
    ]);
  });

  it('should mark my own mention as "a você"', () => {
    const parts = mentionParts(message, 'bruno', NOBODY_BLOCKED);

    expect(parts[2]).toEqual({ start: 7, text: '@Bruno', kind: 'mentionSelf' });
    expect(parts[0]?.kind).toBe('mention');
  });

  it('should not mark "a você" when I blocked the author (Q-DM-20 = A)', () => {
    const parts = mentionParts(message, 'bruno', uid => uid === 'carla');

    expect(parts[2]?.kind).toBe('mention');
  });

  it('should keep the name as written after a rename (Q-MEN-4 = A)', () => {
    const parts = mentionParts({ ...message, mentions: { bruno: 'Bruno' } }, 'dan', NOBODY_BLOCKED);

    expect(parts.map(part => part.text).join('')).toBe(message.text);
    expect(parts.find(part => part.kind === 'mention')?.text).toBe('@Bruno');
  });

  it('should prefer the longer name at the same position', () => {
    const parts = mentionParts(
      { text: '@Ana Paula oi', senderUid: 'x', mentions: { ana: 'Ana', paula: 'Ana Paula' } },
      'dan',
      NOBODY_BLOCKED,
    );

    expect(parts[0]).toEqual({ start: 0, text: '@Ana Paula', kind: 'mention' });
  });

  it('should return a single plain part for old messages without mentions', () => {
    expect(mentionParts({ text: '@Ana oi', senderUid: 'x' }, 'ana', NOBODY_BLOCKED)).toEqual([
      { start: 0, text: '@Ana oi', kind: 'plain' },
    ]);
  });

  it('should not highlight a mentioned name that is not in the text', () => {
    const parts = mentionParts({ text: 'oi', senderUid: 'x', mentions: { ana: 'Ana' } }, 'ana', NOBODY_BLOCKED);

    expect(parts).toEqual([{ start: 0, text: 'oi', kind: 'plain' }]);
  });
});

describe('mentionsMe', () => {
  const message = { text: '@Bruno oi', senderUid: 'ana', mentions: { bruno: 'Bruno' } };

  it('should be true for the mentioned member', () => {
    expect(mentionsMe(message, 'bruno', NOBODY_BLOCKED)).toBe(true);
  });

  it('should be false for other members and for the author', () => {
    expect(mentionsMe(message, 'carla', NOBODY_BLOCKED)).toBe(false);
    expect(mentionsMe({ ...message, senderUid: 'bruno' }, 'bruno', NOBODY_BLOCKED)).toBe(false);
  });

  it('should be false when I blocked the author', () => {
    expect(mentionsMe(message, 'bruno', uid => uid === 'ana')).toBe(false);
  });
});

describe('draftParts (campo)', () => {
  it('should mark only intact mentions', () => {
    expect(
      draftParts('oi @Ana e @Bru', [
        { uid: 'ana', name: 'Ana', start: 3 },
        { uid: 'bruno', name: 'Bruno', start: 10 },
      ]),
    ).toEqual([
      { start: 0, text: 'oi ', isMention: false },
      { start: 3, text: '@Ana', isMention: true },
      { start: 7, text: ' e @Bru', isMention: false },
    ]);
  });
});

describe('mentionCandidates (BR-MEN-002)', () => {
  const identityOf = (uid: string) =>
    uid === 'pedro'
      ? { name: 'Usuário excluído', isDeleted: true }
      : { name: uid.charAt(0).toUpperCase() + uid.slice(1), photo: `${uid}.jpg` };
  const members = [
    { id: 'me' },
    { id: 'ana' },
    { id: 'bruno' },
    { id: 'carla', leftAt: 5 },
    { id: 'davi' },
    { id: 'pedro' },
  ];

  it('should list active members without me, who left, who I blocked or deleted accounts', () => {
    const candidates = mentionCandidates(members, {
      myUid: 'me',
      isBlockedByMe: uid => uid === 'davi',
      identityOf,
    });

    expect(candidates).toEqual([
      { uid: 'ana', name: 'Ana', photo: 'ana.jpg' },
      { uid: 'bruno', name: 'Bruno', photo: 'bruno.jpg' },
    ]);
  });

  it('should keep who blocked me (the app does not know it)', () => {
    const candidates = mentionCandidates([{ id: 'davi' }], {
      myUid: 'me',
      isBlockedByMe: NOBODY_BLOCKED,
      identityOf,
    });

    expect(candidates.map(candidate => candidate.uid)).toEqual(['davi']);
  });

  it('should be empty when only I remain', () => {
    expect(
      mentionCandidates([{ id: 'me' }], { myUid: 'me', isBlockedByMe: NOBODY_BLOCKED, identityOf }),
    ).toEqual([]);
  });
});

describe('sameMentions', () => {
  it('should compare people and names, ignoring order', () => {
    expect(sameMentions({ ana: 'Ana', bia: 'Bia' }, { bia: 'Bia', ana: 'Ana' })).toBe(true);
    expect(sameMentions(null, null)).toBe(true);
  });

  it('should differ when a person or a name changes', () => {
    expect(sameMentions({ ana: 'Ana' }, null)).toBe(false);
    expect(sameMentions({ ana: 'Ana' }, { ana: 'Ana Paula' })).toBe(false);
    expect(sameMentions({ ana: 'Ana' }, { bia: 'Bia' })).toBe(false);
  });
});

describe('marca de menção (STEP-MEN-02, D-P6-8, BR-MEN-007)', () => {
  const summary = {
    updatedAt: 2000,
    lastSenderUid: 'bia',
    lastMentionAt: 2000,
    lastMentionBy: 'bia',
  };
  const nobodyBlocked = () => false;

  describe('lastMessageMentionsMe', () => {
    it('should be true when the mark is from the last message and its author', () => {
      expect(lastMessageMentionsMe(summary)).toBe(true);
    });

    it('should be false when a later message moved updatedAt', () => {
      expect(lastMessageMentionsMe({ ...summary, updatedAt: 3000 })).toBe(false);
    });

    it('should be false when the last message is from someone else', () => {
      expect(lastMessageMentionsMe({ ...summary, lastSenderUid: 'caio' })).toBe(false);
    });

    it('should be false without a mark', () => {
      expect(lastMessageMentionsMe({ updatedAt: 2000, lastSenderUid: 'bia' })).toBe(false);
    });
  });

  describe('hasMentionMark', () => {
    it('should show the mark while it is in the summary', () => {
      expect(hasMentionMark(summary, nobodyBlocked)).toBe(true);
    });

    it('should hide the mark when I blocked its author (BR-MEN-002)', () => {
      expect(hasMentionMark(summary, uid => uid === 'bia')).toBe(false);
    });

    it('should hide the mark after it is cleared', () => {
      expect(hasMentionMark({}, nobodyBlocked)).toBe(false);
    });
  });

  it('should clear both fields together («MENTION_PAIR»)', () => {
    expect(clearMentionMark('me', 'G1')).toEqual({
      'conversations/me/G1/lastMentionAt': null,
      'conversations/me/G1/lastMentionBy': null,
    });
  });

  describe('withMentionSuffix', () => {
    it('should add ", menção a você" when there is a mark', () => {
      expect(withMentionSuffix('Equipe, 2 não lidas', true)).toBe(
        'Equipe, 2 não lidas, menção a você',
      );
    });

    it('should keep the label as it is without a mark', () => {
      expect(withMentionSuffix('Equipe', false)).toBe('Equipe');
    });
  });
});
