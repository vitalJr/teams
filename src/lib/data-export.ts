// "Baixar meus dados" (STEP-DEL-03, FR-DEL-003, BR-DEL-014, W31): regras puras
// do arquivo exportado. As leituras ficam em modules/export.

import { DELETED_USER_NAME } from './deleted-users';
import { UNKNOWN_CONTACT_NAME, UNSUPPORTED_MESSAGE_TEXT } from './format';
import { compareMessages, mergeMessages } from './message-history';
import { DELETED_MESSAGE_TEXT } from './message-delete';
import type { Post } from './posts';
import type { RichProfile } from './rich-profile';

/** Identifica o arquivo e a versão do formato, para quem for lê-lo depois. */
export const EXPORT_FORMAT = 'prosa-meus-dados';
export const EXPORT_FORMAT_VERSION = 1;

/** Página das leituras de mensagens: o máximo que a regra aceita (W31). */
export const EXPORT_PAGE_SIZE = 100;

/** Num grupo de que saí, só as últimas 100 até a saída (Q-DEL-6 = A). */
export const LEFT_GROUP_MESSAGE_LIMIT = 100;

/** Autor das minhas mensagens no arquivo (Q-DM-15 = A). */
export const OWN_AUTHOR_NAME = 'Você';

export const EXPORT_BUTTON_LABEL = 'Baixar meus dados';
export const EXPORT_GENERATING_LABEL = 'Gerando arquivo…';
export const EXPORT_BUTTON_HINT = 'Gera um arquivo com seus dados para guardar.';
export const EXPORT_FAILED_MESSAGE =
  'Não foi possível gerar o arquivo. Tente novamente.';

export type ExportedMessageType =
  | 'text'
  | 'image'
  | 'deleted'
  | 'system'
  | 'unsupported';

/**
 * Uma mensagem como o app a mostra: o autor só pelo nome exibido (sem uid nem
 * e-mail), a data e hora, o texto ou a legenda e, na imagem, só a miniatura.
 * Mensagens de sistema não têm autor: o texto já traz os nomes.
 */
export type ExportedMessage = {
  author?: string;
  sentAt: string;
  type: ExportedMessageType;
  text: string;
  thumbnail?: string;
  edited?: true;
};

export type ExportedConversation = {
  type: 'direct' | 'group';
  name: string;
  archived: boolean;
  /** Só em grupos: saí ou fui removido (o arquivo traz só as últimas 100). */
  left?: boolean;
  messages: ExportedMessage[];
};

export type ExportedContact = { name: string; email: string; addedAt: string };
export type ExportedBlock = { name: string; email: string; blockedAt: string };
export type ExportedReceivedRequest = {
  name: string;
  email: string;
  receivedAt: string;
};
export type ExportedSentRequest = {
  name: string;
  email: string;
  sentAt: string;
};

export type ExportedRichProfile = {
  mood: string | null;
  aboutMe: string | null;
  interests: string | null;
};

/** Perfil rico no arquivo: os três campos sempre presentes, vazio = `null`. */
export function toExportedRichProfile(
  profile: RichProfile | null,
): ExportedRichProfile {
  return {
    mood: profile?.mood ?? null,
    aboutMe: profile?.aboutMe ?? null,
    interests: profile?.interests ?? null,
  };
}

/** Recado recebido no meu perfil: o autor pelo nome exibido (BR-SOC-015). */
export type ExportedReceivedScrap = { author: string; sentAt: string; text: string };
/** Recado que escrevi: o dono do perfil pelo nome exibido, sem uid (S-SOC-20). */
export type ExportedWrittenScrap = { profile: string; sentAt: string; text: string };

/**
 * Comentário que escrevi (STEP-SOC-06, BR-SOC-015): o dono da postagem pelo
 * nome como o app mostra, sem uid (S-SOC-20).
 */
export type ExportedWrittenComment = { post: string; sentAt: string; text: string };

/** Visita que fiz (STEP-SOC-08, BR-SOC-015): o perfil como o app mostra, sem uid. */
export type ExportedMadeVisit = { profile: string; visitedAt: string };

/** Visitas no arquivo: a minha escolha e as que fiz (as recebidas não entram). */
export type ExportedVisits = { shareVisits: boolean; made: ExportedMadeVisit[] };

/** Postagem minha no arquivo (STEP-SOC-04, BR-SOC-015): com foto, só a prévia. */
export type ExportedPost = {
  publishedAt: string;
  text: string | null;
  likeCount: number;
  commentCount: number;
  preview?: string;
};

/** Postagem no arquivo: texto vazio = `null`; a prévia só quando há foto. */
export function toExportedPost(
  post: Pick<Post, 'createdAt' | 'text' | 'likeCount' | 'commentCount'>,
  preview: string | undefined,
): ExportedPost {
  return {
    publishedAt: toExportDate(post.createdAt),
    text: post.text ?? null,
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    ...(preview === undefined ? {} : { preview }),
  };
}

/** Mais antiga primeiro, como as mensagens no arquivo. */
export const byOldestPublishedAt = (
  firstPost: { publishedAt: string },
  secondPost: { publishedAt: string },
): number => firstPost.publishedAt.localeCompare(secondPost.publishedAt);

/** Situação de um depoimento no arquivo. */
export type ExportedTestimonialStatus = 'pending' | 'approved';
/** Depoimento recebido no meu perfil: o autor pelo nome exibido (BR-SOC-015). */
export type ExportedReceivedTestimonial = {
  author: string;
  status: ExportedTestimonialStatus;
  sentAt: string;
  updatedAt: string;
  text: string;
};
/** Depoimento que escrevi: o dono do perfil pelo nome exibido, sem uid (S-SOC-20). */
export type ExportedWrittenTestimonial = Omit<
  ExportedReceivedTestimonial,
  'author'
> & { profile: string };

/** Dono de um perfil onde escrevi, quando o app não tem o nome (S-SOC-20). */
export const OTHER_PROFILE_NAME = 'Perfil de outra pessoa';

/** Autor de um recado recebido: excluído, nome público (contato) ou o copiado. */
export function receivedScrapAuthorName(sources: {
  isDeleted: boolean;
  publicName?: string;
  copiedName: string;
}): string {
  if (sources.isDeleted) {
    return DELETED_USER_NAME;
  }
  return sources.publicName ?? sources.copiedName;
}

/**
 * Dono do perfil onde escrevi: excluído, nome público (contato), nome do
 * resumo 1:1, senão "Perfil de outra pessoa" (BR-SOC-015, S-SOC-20).
 */
export function writtenScrapProfileName(sources: {
  isDeleted: boolean;
  publicName?: string;
  summaryName?: string;
}): string {
  if (sources.isDeleted) {
    return DELETED_USER_NAME;
  }
  return (
    [sources.publicName, sources.summaryName].find(
      name => name !== undefined && name.trim() !== '',
    ) ?? OTHER_PROFILE_NAME
  );
}

/** Dono de uma postagem onde comentei, quando o app não tem o nome (S-SOC-20). */
export const OTHER_POST_NAME = 'Postagem de outra pessoa';
/** Dono da postagem onde comentei sou eu (BR-SOC-015: "Você"). */
export const MY_POST_NAME = 'Você';

/**
 * Dono da postagem onde comentei: eu ("Você"), excluído, nome público
 * (contato), nome do resumo 1:1, senão "Postagem de outra pessoa"
 * (BR-SOC-015, S-SOC-20).
 */
export function writtenCommentPostName(sources: {
  isMine: boolean;
  isDeleted: boolean;
  publicName?: string;
  summaryName?: string;
}): string {
  if (sources.isMine) {
    return MY_POST_NAME;
  }
  const name = writtenScrapProfileName(sources);
  return name === OTHER_PROFILE_NAME ? OTHER_POST_NAME : name;
}

/** Mais antigo primeiro, como as mensagens no arquivo. */
export const byOldestSentAt = (
  firstItem: { sentAt: string },
  secondItem: { sentAt: string },
): number => firstItem.sentAt.localeCompare(secondItem.sentAt);

export type DataExport = {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_FORMAT_VERSION;
  exportedAt: string;
  profile: { name: string; email: string; photo: string | null };
  /** Perfil rico (STEP-SOC-01, BR-SOC-015): campo vazio = `null`. */
  richProfile: ExportedRichProfile;
  /** Recados (STEP-SOC-02, BR-SOC-015): recebidos e escritos nos outros. */
  scraps: { received: ExportedReceivedScrap[]; written: ExportedWrittenScrap[] };
  /** Depoimentos (STEP-SOC-03, BR-SOC-015): recebidos e escritos, pendentes e aprovados. */
  testimonials: {
    received: ExportedReceivedTestimonial[];
    written: ExportedWrittenTestimonial[];
  };
  /** Minhas postagens (STEP-SOC-04, BR-SOC-015), mais antiga primeiro. */
  posts: ExportedPost[];
  /** Comentários que escrevi (STEP-SOC-06, BR-SOC-015), mais antigo primeiro. */
  comments: ExportedWrittenComment[];
  /** Visitas (STEP-SOC-08, BR-SOC-015): a configuração e as que fiz. */
  visits: ExportedVisits;
  contacts: ExportedContact[];
  blockedUsers: ExportedBlock[];
  requests: {
    received: ExportedReceivedRequest[];
    sent: ExportedSentRequest[];
  };
  conversations: ExportedConversation[];
};

/** Data e hora no arquivo: ISO 8601 em UTC, sem ambiguidade de fuso. */
export const toExportDate = (timestamp: number): string =>
  new Date(timestamp).toISOString();

/** Nome do arquivo com a data local da geração, ex.: `prosa-meus-dados-2026-12-27.json`. */
export function exportFileName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}`;
  return `${EXPORT_FORMAT}-${day}.json`;
}

/** Erro interno da geração cancelada (saída da tela): não vira mensagem. */
export class ExportCancelledError extends Error {
  constructor() {
    super('A geração do arquivo foi cancelada.');
    this.name = 'ExportCancelledError';
  }
}

export type ExportCancellation = {
  cancel: () => void;
  isCancelled: () => boolean;
  /** Chamado entre as leituras: interrompe a geração cancelada. */
  throwIfCancelled: () => void;
};

export function createExportCancellation(): ExportCancellation {
  let isCancelled = false;
  return {
    cancel: () => {
      isCancelled = true;
    },
    isCancelled: () => isCancelled,
    throwIfCancelled: () => {
      if (isCancelled) {
        throw new ExportCancelledError();
      }
    },
  };
}

type PagedMessage = { id: string; createdAt: number };

/** Uma página lida: as mensagens válidas e quantos registros vieram (inclusive os descartados). */
export type FetchedPage<M> = { messages: readonly M[]; fetchedCount: number };

/**
 * Lê o histórico inteiro de trás para a frente em páginas de `pageSize`
 * (W31): a primeira sem cursor; as seguintes terminam na mais antiga já lida
 * (que volta repetida e é descartada). Para quando vem menos que uma página
 * ou nenhuma mensagem nova.
 */
export async function readAllPages<M extends PagedMessage>(
  fetchPage: (cursor: M | undefined) => Promise<FetchedPage<M>>,
  pageSize: number,
  cancellation: ExportCancellation,
): Promise<M[]> {
  let collected: M[] = [];
  let cursor: M | undefined;
  for (;;) {
    cancellation.throwIfCancelled();
    const page = await fetchPage(cursor);
    cancellation.throwIfCancelled();
    const knownCount = collected.length;
    collected = mergeMessages(collected, page.messages);
    const hasNewMessages = collected.length > knownCount;
    if (page.fetchedCount < pageSize || !hasNewMessages) {
      return collected;
    }
    cursor = collected[0];
  }
}

/**
 * O que o usuário vê no app (Q-DEL-6 = A): sem as escondidas "para mim" e sem
 * as de até `clearedAt` ("Apagar conversa"), em ordem cronológica.
 */
export function visibleMessages<M extends PagedMessage>(
  messages: readonly M[],
  hiddenIds: ReadonlySet<string>,
  clearedAt: number | undefined,
): M[] {
  return messages
    .filter(
      message =>
        !hiddenIds.has(message.id) &&
        (clearedAt === undefined || message.createdAt > clearedAt),
    )
    .sort(compareMessages);
}

/** As últimas `limit` mensagens, em ordem cronológica (grupo de que saí). */
export function lastMessages<M extends PagedMessage>(
  messages: readonly M[],
  limit: number,
): M[] {
  const sorted = [...messages].sort(compareMessages);
  return sorted.slice(Math.max(sorted.length - limit, 0));
}

/** Autor no arquivo: "Você" para mim; para os outros, o nome que o app mostra. */
export const exportAuthorName = (
  senderUid: string,
  myUid: string,
  nameOf: (uid: string) => string,
): string => (senderUid === myUid ? OWN_AUTHOR_NAME : nameOf(senderUid));

/**
 * Nome do outro numa conversa 1:1, como o app mostra: conta excluída →
 * "Usuário excluído"; contato → perfil público, senão a cópia do contato;
 * senão a cópia do meu resumo; por fim, "Contato".
 */
export function directPartnerName(sources: {
  isDeleted: boolean;
  publicName?: string;
  contactName?: string;
  summaryName?: string;
}): string {
  if (sources.isDeleted) {
    return DELETED_USER_NAME;
  }
  const candidates = [
    sources.publicName,
    sources.contactName,
    sources.summaryName,
  ];
  return (
    candidates.find(name => name !== undefined && name.trim() !== '') ??
    UNKNOWN_CONTACT_NAME
  );
}

/** O mínimo de uma mensagem lida (`MessageSchema`) que o arquivo usa. */
export type ExportSourceMessage = {
  id: string;
  type: string;
  senderUid: string;
  text: string;
  createdAt: number;
  image?: { thumbnail: string };
  editedAt?: number;
  deletedAt?: number;
};

/**
 * Uma mensagem no formato do arquivo (BR-DEL-014): apagada para todos só como
 * "Mensagem apagada"; imagem com a miniatura e a legenda (nunca o anexo);
 * sistema com o texto montado pelo app (`systemText`); tipo desconhecido com o
 * mesmo aviso da tela.
 */
export function toExportedMessage<M extends ExportSourceMessage>(
  message: M,
  context: {
    myUid: string;
    nameOf: (uid: string) => string;
    systemText: (message: M) => string;
  },
): ExportedMessage {
  const sentAt = toExportDate(message.createdAt);
  if (message.type === 'system') {
    return { sentAt, type: 'system', text: context.systemText(message) };
  }
  const author = exportAuthorName(
    message.senderUid,
    context.myUid,
    context.nameOf,
  );
  if (message.deletedAt !== undefined) {
    return { author, sentAt, type: 'deleted', text: DELETED_MESSAGE_TEXT };
  }
  const edited = message.editedAt === undefined ? {} : { edited: true as const };
  if (message.type === 'text') {
    return { author, sentAt, type: 'text', text: message.text, ...edited };
  }
  if (message.type === 'image') {
    const thumbnail =
      message.image === undefined ? {} : { thumbnail: message.image.thumbnail };
    return {
      author,
      sentAt,
      type: 'image',
      text: message.text,
      ...thumbnail,
      ...edited,
    };
  }
  return { author, sentAt, type: 'unsupported', text: UNSUPPORTED_MESSAGE_TEXT };
}

/** Conversas da mais recente para a mais antiga, como na aba Conversas. */
export const byMostRecent = (
  firstItem: { updatedAt: number },
  secondItem: { updatedAt: number },
): number => secondItem.updatedAt - firstItem.updatedAt;
