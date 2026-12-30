// Denúncia (STEP-SOC-09, FR-SOC-015, BR-SOC-011, W48): textos, quem pode
// denunciar, a gravação em duas metades e a parte do W30 (Q-SOC-1 = C).
import {
  alreadyReportedMessage,
  blockWarning,
  buildMyReportsRemoval,
  buildReportWrite,
  canReport,
  commentReportTarget,
  postReportTarget,
  REPORT_REASONS,
  reportContentKey,
  reportQuestion,
  reportSentMessage,
  reportTitle,
  scrapReportTarget,
  testimonialReportTarget,
  type ReportTarget,
} from '../src/lib/reports';

const TIMESTAMP = { '.sv': 'timestamp' };

const scrapTarget: ReportTarget = {
  contentType: 'scrap',
  authorUid: 'bob',
  authorName: 'Bob',
  ownerUid: 'alice',
  contentId: 's1',
  text: 'oi',
};

describe('texts', () => {
  it('should offer the four reasons of BR-SOC-011 in order', () => {
    expect(REPORT_REASONS.map(reason => reason.label)).toEqual([
      'Assédio ou ofensa',
      'Conteúdo impróprio',
      'Spam',
      'Outro',
    ]);
    expect(REPORT_REASONS.map(reason => reason.key)).toEqual([
      'harassment',
      'inappropriate',
      'spam',
      'other',
    ]);
  });

  it('should title the modal with the content type', () => {
    expect(reportTitle('scrap')).toBe('Denunciar recado');
    expect(reportTitle('testimonial')).toBe('Denunciar depoimento');
    expect(reportTitle('post')).toBe('Denunciar postagem');
    expect(reportTitle('comment')).toBe('Denunciar comentário');
  });

  it('should ask the question with the author name', () => {
    expect(reportQuestion('scrap', 'Rafael Moura')).toBe(
      'Por que você está denunciando este recado de Rafael Moura?',
    );
  });

  it('should use the feminine demonstrative for a post', () => {
    expect(reportQuestion('post', 'Ana')).toBe(
      'Por que você está denunciando esta postagem de Ana?',
    );
  });

  it('should warn that the author will be blocked', () => {
    expect(blockWarning('Rafael')).toBe(
      'Rafael será bloqueado: vocês deixam de ver o conteúdo um do outro e de conversar. Uma cópia do conteúdo é enviada para análise.',
    );
  });

  it('should confirm the report with the block when it happened', () => {
    expect(reportSentMessage('Bruno', true)).toBe('Denúncia enviada. Bruno foi bloqueado.');
  });

  it('should say I already reported it and that the author was blocked again (Q-SOC-11 = A)', () => {
    expect(alreadyReportedMessage('Bruno', true)).toBe(
      'Você já denunciou este conteúdo. Bruno foi bloqueado.',
    );
  });

  it('should say only that I already reported it when the author is still blocked', () => {
    expect(alreadyReportedMessage('Bruno', false)).toBe('Você já denunciou este conteúdo.');
  });

  it('should confirm only the report when the author was already blocked', () => {
    expect(reportSentMessage('Bruno', false)).toBe('Denúncia enviada.');
  });
});

describe('canReport', () => {
  it('should allow reporting content of another person', () => {
    expect(canReport('bob', 'me')).toBe(true);
  });

  it('should not allow reporting my own content', () => {
    expect(canReport('me', 'me')).toBe(false);
  });
});

describe('reportContentKey', () => {
  it('should join type, owner and content id (one report per person per content)', () => {
    expect(reportContentKey('comment', 'alice', '-OK2')).toBe('comment_alice_-OK2');
  });

  it('should give different keys to two testimonials of the same author on different profiles', () => {
    expect(reportContentKey('testimonial', 'alice', 'bob')).not.toBe(
      reportContentKey('testimonial', 'dave', 'bob'),
    );
  });
});

describe('buildReportWrite (W48)', () => {
  it('should write the record, the copy and my socialOut entry with the same key', () => {
    expect(
      buildReportWrite({
        reporterUid: 'carol',
        reportId: 'r1',
        target: scrapTarget,
        reason: 'spam',
        timestamp: TIMESTAMP,
      }),
    ).toEqual({
      'reports/bob/r1': { contentType: 'scrap', reason: 'spam', createdAt: TIMESTAMP },
      'reportCopies/bob/r1': {
        reporterUid: 'carol',
        contentId: 's1',
        ownerUid: 'alice',
        text: 'oi',
      },
      'socialOut/carol/reports/scrap_alice_s1': { authorUid: 'bob', reportId: 'r1' },
    });
  });

  it('should keep only type, reason and date in the record (Q-SOC-1 = C)', () => {
    const changes = buildReportWrite({
      reporterUid: 'carol',
      reportId: 'r1',
      target: scrapTarget,
      reason: 'other',
      timestamp: TIMESTAMP,
    });
    expect(Object.keys(changes['reports/bob/r1'] as object).sort()).toEqual([
      'contentType',
      'createdAt',
      'reason',
    ]);
  });

  it('should copy the preview of a post with photo', () => {
    const changes = buildReportWrite({
      reporterUid: 'bob',
      reportId: 'r2',
      target: { ...scrapTarget, contentType: 'post', authorUid: 'alice', ownerUid: 'alice', contentId: 'p1', hasPhoto: true },
      reason: 'inappropriate',
      preview: 'data:image/jpeg;base64,AAA',
      timestamp: TIMESTAMP,
    });
    expect(changes['reportCopies/alice/r2']).toEqual({
      reporterUid: 'bob',
      contentId: 'p1',
      ownerUid: 'alice',
      text: 'oi',
      preview: 'data:image/jpeg;base64,AAA',
    });
  });

  it('should leave the text out of a post without text', () => {
    const changes = buildReportWrite({
      reporterUid: 'bob',
      reportId: 'r2',
      target: postReportTarget({ id: 'p1', authorUid: 'alice', photo: { width: 1, height: 1 } }, 'Alice'),
      reason: 'spam',
      preview: 'data:x',
      timestamp: TIMESTAMP,
    });
    expect(changes['reportCopies/alice/r2']).not.toHaveProperty('text');
  });

  it('should write postId only for a comment', () => {
    const comment = commentReportTarget(
      { id: 'c1', authorUid: 'bob', text: 'feio' },
      { id: 'p1', authorUid: 'alice' },
      'Bob',
    );
    const changes = buildReportWrite({
      reporterUid: 'alice',
      reportId: 'r3',
      target: comment,
      reason: 'harassment',
      timestamp: TIMESTAMP,
    });
    expect(changes['reportCopies/bob/r3']).toEqual({
      reporterUid: 'alice',
      contentId: 'c1',
      ownerUid: 'alice',
      postId: 'p1',
      text: 'feio',
    });
    expect(changes['socialOut/alice/reports/comment_alice_c1']).toEqual({ authorUid: 'bob', reportId: 'r3' });
  });
});

describe('report targets', () => {
  it('should build a scrap target on the owner profile', () => {
    expect(scrapReportTarget({ id: 's1', authorUid: 'bob', text: 'oi' }, 'alice', 'Bob')).toEqual(
      scrapTarget,
    );
  });

  it('should key a testimonial by its author uid', () => {
    expect(testimonialReportTarget({ authorUid: 'bob', text: 'legal' }, 'alice', 'Bob')).toEqual({
      contentType: 'testimonial',
      authorUid: 'bob',
      authorName: 'Bob',
      ownerUid: 'alice',
      contentId: 'bob',
      text: 'legal',
    });
  });

  it('should make the author the owner of a post and flag the photo', () => {
    expect(postReportTarget({ id: 'p1', authorUid: 'alice', text: 'praia' }, 'Alice')).toEqual({
      contentType: 'post',
      authorUid: 'alice',
      authorName: 'Alice',
      ownerUid: 'alice',
      contentId: 'p1',
      text: 'praia',
      hasPhoto: false,
    });
  });
});

describe('buildMyReportsRemoval (W30, Q-SOC-1 = C)', () => {
  it('should delete each copy I made with my entry and never touch reports', () => {
    expect(
      buildMyReportsRemoval('carol', [{ contentKey: 'scrap_alice_s1', authorUid: 'bob', reportId: 'r1' }]),
    ).toEqual({
      'reportCopies/bob/r1': null,
      'socialOut/carol/reports/scrap_alice_s1': null,
    });
  });

  it('should return nothing without reports', () => {
    expect(buildMyReportsRemoval('carol', [])).toEqual({});
  });

  it('should never write a path inside reportCopies/me', () => {
    expect(
      buildMyReportsRemoval('carol', [{ contentKey: 'scrap_alice_s1', authorUid: 'carol', reportId: 'r1' }]),
    ).toEqual({ 'socialOut/carol/reports/scrap_alice_s1': null });
  });
});
