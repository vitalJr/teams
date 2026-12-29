// Depoimentos (STEP-SOC-03): regras puras de W35–W37, listas e textos.
import {
  arrivedTestimonialIds,
  buildTestimonialApproval,
  buildTestimonialDeletion,
  buildTestimonialWrite,
  canSendTestimonial,
  myTestimonialFrom,
  newestUpdatedAt,
  pendingCountAccessibilityText,
  pendingSegmentLabel,
  pendingTagText,
  sortApproved,
  sortPending,
  testimonialAccessibilityLabel,
  testimonialCounterText,
  withoutHiddenAuthors,
  type ApprovedTestimonial,
  type PendingTestimonial,
} from '../src/lib/testimonials';

const TS = { '.sv': 'timestamp' };

const pending = (
  authorUid: string,
  updatedAt: number,
  overrides: Partial<PendingTestimonial> = {},
): PendingTestimonial => ({
  authorUid,
  authorName: 'Bruno',
  text: 'Ótima pessoa',
  createdAt: 100,
  updatedAt,
  wasApproved: false,
  ...overrides,
});

const approved = (authorUid: string, approvedAt: number): ApprovedTestimonial => ({
  authorUid,
  authorName: 'Carla',
  text: 'Amiga de verdade',
  createdAt: 50,
  updatedAt: 60,
  approvedAt,
});

describe('buildTestimonialWrite (W35)', () => {
  const baseInput = {
    authorUid: 'bruno',
    authorName: 'Bruno',
    ownerUid: 'ana',
    text: '  Ótima pessoa  ',
    timestamp: TS,
  };

  it('should create a pending testimonial with the trimmed text and the socialOut entry', () => {
    const changes = buildTestimonialWrite({ ...baseInput, current: { state: 'none' } });

    expect(changes).toEqual({
      'testimonialsPending/ana/bruno': {
        authorName: 'Bruno',
        text: 'Ótima pessoa',
        createdAt: TS,
        updatedAt: TS,
      },
      'socialOut/bruno/testimonials/ana': true,
    });
  });

  it('should keep createdAt and leave wasApproved out when editing a pending one', () => {
    const changes = buildTestimonialWrite({
      ...baseInput,
      current: { state: 'pending', testimonial: pending('bruno', 200) },
    });

    expect(changes['testimonialsPending/ana/bruno']).toEqual({
      authorName: 'Bruno',
      text: 'Ótima pessoa',
      createdAt: 100,
      updatedAt: TS,
    });
    expect(changes).not.toHaveProperty('testimonialsApproved/ana/bruno');
  });

  it('should move an edited approved testimonial back to pending with wasApproved (11A)', () => {
    const changes = buildTestimonialWrite({
      ...baseInput,
      current: { state: 'approved', testimonial: approved('bruno', 70) },
    });

    expect(changes['testimonialsApproved/ana/bruno']).toBeNull();
    expect(changes['testimonialsPending/ana/bruno']).toEqual({
      authorName: 'Bruno',
      text: 'Ótima pessoa',
      createdAt: 50,
      updatedAt: TS,
      wasApproved: true,
    });
  });

  it('should keep wasApproved on later edits of the same pending testimonial', () => {
    const changes = buildTestimonialWrite({
      ...baseInput,
      current: {
        state: 'pending',
        testimonial: pending('bruno', 200, { wasApproved: true }),
      },
    });

    expect(changes['testimonialsPending/ana/bruno']).toMatchObject({
      wasApproved: true,
    });
  });
});

describe('buildTestimonialApproval (W36)', () => {
  it('should copy the shown pending testimonial to approved without wasApproved and remove the pending one', () => {
    const changes = buildTestimonialApproval(
      'ana',
      pending('bruno', 200, { wasApproved: true }),
      TS,
    );

    expect(changes).toEqual({
      'testimonialsApproved/ana/bruno': {
        authorName: 'Bruno',
        text: 'Ótima pessoa',
        createdAt: 100,
        updatedAt: 200,
        approvedAt: TS,
      },
      'testimonialsPending/ana/bruno': null,
    });
  });
});

describe('buildTestimonialDeletion (W37)', () => {
  it('should delete pending and approved but keep the author socialOut entry when the owner deletes', () => {
    expect(
      buildTestimonialDeletion({ myUid: 'ana', ownerUid: 'ana', authorUid: 'bruno' }),
    ).toEqual({
      'testimonialsPending/ana/bruno': null,
      'testimonialsApproved/ana/bruno': null,
    });
  });

  it('should also delete my socialOut entry when I delete my own testimonial', () => {
    expect(
      buildTestimonialDeletion({ myUid: 'bruno', ownerUid: 'ana', authorUid: 'bruno' }),
    ).toEqual({
      'testimonialsPending/ana/bruno': null,
      'testimonialsApproved/ana/bruno': null,
      'socialOut/bruno/testimonials/ana': null,
    });
  });
});

describe('form helpers', () => {
  it('should disable sending an empty or whitespace-only text', () => {
    expect(canSendTestimonial('')).toBe(false);
    expect(canSendTestimonial('   ')).toBe(false);
    expect(canSendTestimonial(' oi ')).toBe(true);
  });

  it('should show the counter only from 90% of the 1000 limit', () => {
    expect(testimonialCounterText('a'.repeat(899))).toBeNull();
    expect(testimonialCounterText('a'.repeat(900))).toBe('900/1000');
    expect(testimonialCounterText('a'.repeat(1000))).toBe('1000/1000');
  });
});

describe('lists', () => {
  it('should sort approved testimonials by approvedAt, newest first', () => {
    const sorted = sortApproved([approved('carla', 10), approved('davi', 30)]);
    expect(sorted.map(testimonial => testimonial.authorUid)).toEqual(['davi', 'carla']);
  });

  it('should sort pending testimonials by updatedAt, newest first', () => {
    const sorted = sortPending([pending('bruno', 200), pending('carla', 300)]);
    expect(sorted.map(testimonial => testimonial.authorUid)).toEqual(['carla', 'bruno']);
  });

  it('should hide authors I blocked or whose account was deleted', () => {
    const visible = withoutHiddenAuthors(
      [pending('bruno', 1), pending('carla', 2)],
      new Set(['carla']),
    );
    expect(visible.map(testimonial => testimonial.authorUid)).toEqual(['bruno']);
  });

  it('should return the newest updatedAt, or null for an empty list', () => {
    expect(newestUpdatedAt([])).toBeNull();
    expect(newestUpdatedAt([pending('bruno', 5), pending('carla', 9)])).toBe(9);
  });

  it('should mark as arrived only testimonials updated after the first load', () => {
    const arrived = arrivedTestimonialIds(
      [pending('bruno', 100), pending('carla', 300)],
      200,
    );
    expect([...arrived]).toEqual(['carla']);
  });

  it('should mark nothing as arrived before the first load', () => {
    expect(arrivedTestimonialIds([pending('bruno', 300)], null).size).toBe(0);
  });
});

describe('myTestimonialFrom', () => {
  it('should prefer the pending testimonial, then the approved one, then none', () => {
    expect(myTestimonialFrom(pending('me', 1), approved('me', 2)).state).toBe('pending');
    expect(myTestimonialFrom(null, approved('me', 2)).state).toBe('approved');
    expect(myTestimonialFrom(null, null)).toEqual({ state: 'none' });
  });
});

describe('texts', () => {
  it('should label the pending segment and tag with the count', () => {
    expect(pendingSegmentLabel(3)).toBe('Pendentes (3)');
    expect(pendingTagText(1)).toBe('1 pendente');
    expect(pendingTagText(2)).toBe('2 pendentes');
  });

  it('should read the pending count for the Account badge', () => {
    expect(pendingCountAccessibilityText(1)).toBe('1 depoimento pendente');
    expect(pendingCountAccessibilityText(4)).toBe('4 depoimentos pendentes');
  });

  it('should build the accessibility label with the pending status', () => {
    expect(
      testimonialAccessibilityLabel({
        authorName: 'Bruno',
        dateText: 'ontem',
        text: 'oi',
        isPending: true,
      }),
    ).toBe('Depoimento de Bruno, aguardando aprovação, ontem: oi');
    expect(
      testimonialAccessibilityLabel({
        authorName: 'Bruno',
        dateText: 'ontem',
        text: 'oi',
        isPending: false,
      }),
    ).toBe('Depoimento de Bruno, ontem: oi');
  });
});
