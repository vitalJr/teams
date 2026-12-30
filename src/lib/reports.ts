// Denúncia (STEP-SOC-09, FR-SOC-015, BR-SOC-011, write-sets W48): regras
// puras da gravação e dos textos. A denúncia vai em duas metades com a mesma
// chave (Q-SOC-1 = C, rules-design §38.2): `reports` (tipo, motivo, data),
// que fica depois de uma exclusão de conta, e `reportCopies` (quem denunciou,
// dono, ids e cópia do conteúdo), que a exclusão apaga.

export type ReportContentType = 'scrap' | 'testimonial' | 'post' | 'comment';

export type ReportReason = 'harassment' | 'inappropriate' | 'spam' | 'other';

/**
 * O conteúdo denunciado, como a tela o mostra. `contentId`: id do recado, da
 * postagem ou do comentário; no depoimento, o uid do autor (W48). `ownerUid`:
 * dono do perfil (recado, depoimento) ou da postagem (postagem, comentário).
 */
export type ReportTarget = {
  contentType: ReportContentType;
  authorUid: string;
  /** Nome do autor como a tela mostra (título, aviso e Snackbar). */
  authorName: string;
  ownerUid: string;
  contentId: string;
  /** Só no comentário: a postagem onde ele está. */
  postId?: string;
  /** Texto exato do conteúdo (a regra compara com o atual). */
  text?: string;
  /** Postagem com foto: a cópia leva a prévia (lida ao enviar). */
  hasPhoto?: boolean;
};

/** Entrada de `socialOut/me/reports/{k}`: a minha denúncia de um conteúdo. */
export type MyReportRef = { contentKey: string; authorUid: string; reportId: string };

/** Prazo da gravação (design social §4: sem resposta em 15 s). */
export const REPORT_TIMEOUT_MS = 15000;

export const REPORT_LABEL = 'Denunciar';
export const REPORT_AND_BLOCK_LABEL = 'Denunciar e bloquear';
export const REPORT_FAILED_MESSAGE =
  'Não foi possível enviar a denúncia. Tente de novo.';
export const REPORT_SENT_MESSAGE = 'Denúncia enviada.';

/** Motivos na ordem da tela (BR-SOC-011). */
export const REPORT_REASONS: readonly { key: ReportReason; label: string }[] = [
  { key: 'harassment', label: 'Assédio ou ofensa' },
  { key: 'inappropriate', label: 'Conteúdo impróprio' },
  { key: 'spam', label: 'Spam' },
  { key: 'other', label: 'Outro' },
];

const CONTENT_NOUNS: Record<ReportContentType, { noun: string; demonstrative: string }> = {
  scrap: { noun: 'recado', demonstrative: 'este' },
  testimonial: { noun: 'depoimento', demonstrative: 'este' },
  post: { noun: 'postagem', demonstrative: 'esta' },
  comment: { noun: 'comentário', demonstrative: 'este' },
};

/** Título do modal: "Denunciar recado". */
export const reportTitle = (contentType: ReportContentType) =>
  `${REPORT_LABEL} ${CONTENT_NOUNS[contentType].noun}`;

/** "Por que você está denunciando este recado de Rafael?" ("esta postagem"). */
export function reportQuestion(
  contentType: ReportContentType,
  authorName: string,
): string {
  const { noun, demonstrative } = CONTENT_NOUNS[contentType];
  return `Por que você está denunciando ${demonstrative} ${noun} de ${authorName}?`;
}

/** Aviso do bloqueio que vem junto (só quando o autor ainda não está bloqueado). */
export const blockWarning = (authorName: string) =>
  `${authorName} será bloqueado: vocês deixam de ver o conteúdo um do outro e de conversar. Uma cópia do conteúdo é enviada para análise.`;

/** Snackbar do resultado (FR-SOC-015). */
export const reportSentMessage = (authorName: string, didBlock: boolean) =>
  didBlock ? `${REPORT_SENT_MESSAGE} ${authorName} foi bloqueado.` : REPORT_SENT_MESSAGE;

export const ALREADY_REPORTED_MESSAGE = 'Você já denunciou este conteúdo.';

/**
 * Conteúdo que eu já tinha denunciado (Q-SOC-11 = A): nenhuma denúncia nova;
 * só o bloqueio, se o autor tinha sido desbloqueado.
 */
export const alreadyReportedMessage = (authorName: string, didBlock: boolean) =>
  didBlock ? `${ALREADY_REPORTED_MESSAGE} ${authorName} foi bloqueado.` : ALREADY_REPORTED_MESSAGE;

/** "Denunciar" aparece só no conteúdo de outra pessoa (BR-SOC-011). */
export const canReport = (authorUid: string, myUid: string) => authorUid !== myUid;

/**
 * Chave de `socialOut/me/reports`: tipo + dono + id (uma denúncia por pessoa
 * por conteúdo). O dono entra porque o id do depoimento é o uid do autor,
 * igual em todos os perfis onde ele escreveu.
 */
export const reportContentKey = (
  contentType: ReportContentType,
  ownerUid: string,
  contentId: string,
) => `${contentType}_${ownerUid}_${contentId}`;

/**
 * W48 sem o bloqueio: as duas metades da denúncia e a minha entrada em
 * `socialOut`. O W9 (bloquear o autor) vai junto quando ele ainda não está
 * bloqueado; quem chama soma as linhas.
 */
export function buildReportWrite({
  reporterUid,
  reportId,
  target,
  reason,
  preview,
  timestamp,
}: {
  reporterUid: string;
  reportId: string;
  target: ReportTarget;
  reason: ReportReason;
  /** Prévia da foto (data URL), só na postagem com foto. */
  preview?: string;
  timestamp: object;
}): Record<string, unknown> {
  const { contentType, authorUid, ownerUid, contentId, postId, text } = target;
  return {
    [`reports/${authorUid}/${reportId}`]: { contentType, reason, createdAt: timestamp },
    [`reportCopies/${authorUid}/${reportId}`]: {
      reporterUid,
      contentId,
      ownerUid,
      ...(contentType === 'comment' && postId !== undefined ? { postId } : {}),
      ...(text !== undefined ? { text } : {}),
      ...(preview !== undefined ? { preview } : {}),
    },
    [`socialOut/${reporterUid}/reports/${reportContentKey(contentType, ownerUid, contentId)}`]: {
      authorUid,
      reportId,
    },
  };
}

/**
 * Parte da denúncia no W30 (Q-SOC-1 = C, rules-design §38.3), como quem
 * denunciou: cada cópia que fiz sai com a minha entrada; `reports/{a}/{id}`
 * fica. Como denunciado, `reportCopies/me` sai inteiro com as listas próprias.
 */
export function buildMyReportsRemoval(
  myUid: string,
  myReports: readonly MyReportRef[],
): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  myReports.forEach(({ contentKey, authorUid, reportId }) => {
    // `reportCopies/me` já sai inteiro: o SDK recusa um caminho dentro de outro.
    if (authorUid !== myUid) {
      changes[`reportCopies/${authorUid}/${reportId}`] = null;
    }
    changes[`socialOut/${myUid}/reports/${contentKey}`] = null;
  });
  return changes;
}

/** Recado de `authorUid` no perfil de `ownerUid`. */
export const scrapReportTarget = (
  scrap: { id: string; authorUid: string; text: string },
  ownerUid: string,
  authorName: string,
): ReportTarget => ({
  contentType: 'scrap',
  authorUid: scrap.authorUid,
  authorName,
  ownerUid,
  contentId: scrap.id,
  text: scrap.text,
});

/** Depoimento (pendente ou aprovado): o id é o uid do autor (W48). */
export const testimonialReportTarget = (
  testimonial: { authorUid: string; text: string },
  ownerUid: string,
  authorName: string,
): ReportTarget => ({
  contentType: 'testimonial',
  authorUid: testimonial.authorUid,
  authorName,
  ownerUid,
  contentId: testimonial.authorUid,
  text: testimonial.text,
});

/** Postagem: o dono é o próprio autor; a prévia entra quando há foto. */
export const postReportTarget = (
  post: { id: string; authorUid: string; text?: string; photo?: object },
  authorName: string,
): ReportTarget => ({
  contentType: 'post',
  authorUid: post.authorUid,
  authorName,
  ownerUid: post.authorUid,
  contentId: post.id,
  ...(post.text !== undefined ? { text: post.text } : {}),
  hasPhoto: post.photo !== undefined,
});

/** Comentário na postagem `post` (o dono é o autor da postagem). */
export const commentReportTarget = (
  comment: { id: string; authorUid: string; text: string },
  post: { id: string; authorUid: string },
  authorName: string,
): ReportTarget => ({
  contentType: 'comment',
  authorUid: comment.authorUid,
  authorName,
  ownerUid: post.authorUid,
  contentId: comment.id,
  postId: post.id,
  text: comment.text,
});
