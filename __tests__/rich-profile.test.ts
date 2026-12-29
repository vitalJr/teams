// Perfil rico (STEP-SOC-01, FR-SOC-001, BR-SOC-002, W32): regras puras.
import {
  hasAboutCard,
  hasRichProfileChange,
  isRichProfileEmpty,
  RICH_PROFILE_LIMITS,
  richProfileFields,
  toRichProfileDraft,
  withRichProfileOutcome,
} from '../src/lib/rich-profile';

const draft = (fields: Partial<Record<'mood' | 'aboutMe' | 'interests', string>>) => ({
  mood: '',
  aboutMe: '',
  interests: '',
  ...fields,
});

describe('RICH_PROFILE_LIMITS (BR-SOC-002)', () => {
  it('should limit Humor to 60, Sobre mim to 500 and Interesses to 200', () => {
    expect(RICH_PROFILE_LIMITS).toEqual({ mood: 60, aboutMe: 500, interests: 200 });
  });
});

describe('toRichProfileDraft', () => {
  it('should turn an absent profile into empty fields', () => {
    expect(toRichProfileDraft(null)).toEqual(draft({}));
  });

  it('should keep the saved fields and leave the missing ones empty', () => {
    expect(toRichProfileDraft({ mood: 'Feliz' })).toEqual(draft({ mood: 'Feliz' }));
  });
});

describe('richProfileFields (what W32 writes)', () => {
  it('should trim the spaces at both ends', () => {
    expect(richProfileFields(draft({ mood: '  Feliz  ' }))).toEqual({ mood: 'Feliz' });
  });

  it('should leave out a field that is empty after trimming', () => {
    expect(richProfileFields(draft({ aboutMe: '   \n ', interests: 'Fotos' }))).toEqual({
      interests: 'Fotos',
    });
  });

  it('should write no field when every field is empty', () => {
    expect(richProfileFields(draft({}))).toEqual({});
  });

  it('should keep inner line breaks and emojis', () => {
    expect(richProfileFields(draft({ aboutMe: 'Oi 😀\nTudo bem?' }))).toEqual({
      aboutMe: 'Oi 😀\nTudo bem?',
    });
  });

  it('should keep a 500-character Sobre mim as it is', () => {
    const aboutMe = 'a'.repeat(500);
    expect(richProfileFields(draft({ aboutMe }))).toEqual({ aboutMe });
  });
});

describe('hasRichProfileChange', () => {
  const saved = draft({ mood: 'Feliz' });

  it('should be false when nothing changed', () => {
    expect(hasRichProfileChange(draft({ mood: 'Feliz' }), saved)).toBe(false);
  });

  it('should ignore spaces added at the ends', () => {
    expect(hasRichProfileChange(draft({ mood: ' Feliz ' }), saved)).toBe(false);
  });

  it('should be true when a field is emptied', () => {
    expect(hasRichProfileChange(draft({}), saved)).toBe(true);
  });

  it('should be true when another field is filled', () => {
    expect(hasRichProfileChange(draft({ mood: 'Feliz', interests: 'Fotos' }), saved)).toBe(true);
  });
});

describe('isRichProfileEmpty and hasAboutCard', () => {
  it('should treat an absent profile as empty, without "Sobre"', () => {
    expect(isRichProfileEmpty(null)).toBe(true);
    expect(hasAboutCard(null)).toBe(false);
  });

  it('should not be empty with only the mood, but have no "Sobre"', () => {
    expect(isRichProfileEmpty({ mood: 'Feliz' })).toBe(false);
    expect(hasAboutCard({ mood: 'Feliz' })).toBe(false);
  });

  it('should show "Sobre" with "Sobre mim" or "Interesses"', () => {
    expect(hasAboutCard({ aboutMe: 'Oi' })).toBe(true);
    expect(hasAboutCard({ interests: 'Fotos' })).toBe(true);
  });
});

describe('withRichProfileOutcome', () => {
  it('should keep the other message when W32 did not fail', () => {
    expect(withRichProfileOutcome(null, false)).toBeNull();
    expect(withRichProfileOutcome('Erro do nome.', false)).toBe('Erro do nome.');
  });

  it('should say "Não foi possível salvar. Tente de novo." when only W32 failed', () => {
    expect(withRichProfileOutcome(null, true)).toBe('Não foi possível salvar. Tente de novo.');
  });

  it('should add the rich profile failure after the other message', () => {
    expect(withRichProfileOutcome('Erro do nome.', true)).toBe(
      'Erro do nome. Não foi possível salvar Humor, Sobre mim e Interesses. Tente de novo.',
    );
  });
});
