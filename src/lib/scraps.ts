// Recados (STEP-SOC-02, FR-SOC-003, FR-SOC-004, BR-SOC-003, write-sets W33 e
// W34): regras puras das gravações, da lista e dos textos.

/** Um recado como está em `scraps/{dono}/{id}`. */
export type Scrap = {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAt: number;
};

/** Recado que escrevi no perfil de outra pessoa (`socialOut/me/scraps`). */
export type WrittenScrapRef = { scrapId: string; ownerUid: string };

/** Limite do texto (BR-SOC-003, UTF-16 como na L-DLV-4). */
export const SCRAP_MAX_LENGTH = 500;
/** Intervalo mínimo entre dois recados do mesmo autor (BR-SOC-003). */
export const SCRAP_INTERVAL_MS = 10000;
/** Página da lista (S-SOC-12). */
export const SCRAP_PAGE_SIZE = 20;
/** Recados no cartão do perfil (design social, tokens `preview.scraps`). */
export const SCRAP_PREVIEW_COUNT = 2;
/** Prazo do envio e da exclusão (§9 dos requisitos sociais). */
export const SCRAP_WRITE_TIMEOUT_MS = 15000;
/** O contador aparece a partir de 90% do limite (design social §4). */
export const SCRAP_COUNTER_FROM = 0.9;

export const SCRAPS_CARD_TITLE = 'Recados';
export const NO_SCRAPS_TEXT = 'Nenhum recado ainda.';
export const WRITE_SCRAP_LABEL = 'Escrever recado';
export const SEE_ALL_SCRAPS_LABEL = 'Ver todos';
export const SEE_MORE_SCRAPS_LABEL = 'Ver mais recados';
export const MY_SCRAPS_TITLE = 'Meus recados';
export const DELETE_SCRAP_LABEL = 'Apagar recado';
export const SCRAP_DELETED_MESSAGE = 'Recado apagado.';
export const SCRAP_COOLDOWN_MESSAGE =
  'Aguarde alguns segundos para enviar outro recado.';
export const SCRAP_SEND_FAILED_MESSAGE = 'Não foi possível enviar o recado.';
export const SCRAP_SEND_TIMEOUT_MESSAGE =
  'Não foi possível enviar o recado. Tente de novo.';
export const SCRAP_DELETE_FAILED_MESSAGE =
  'Não foi possível apagar o recado. Tente de novo.';
export const SCRAP_GONE_MESSAGE = 'Este conteúdo não existe mais.';

export const scrapsTitle = (ownerName: string) => `Recados de ${ownerName}`;
export const scrapPlaceholder = (ownerName: string) =>
  `Escreva um recado para ${ownerName}…`;
export const newScrapsPillText = (count: number) =>
  count === 1 ? '1 novo recado' : `${count} novos recados`;

/** W33: recado, entrada "o que escrevi" e marca de intervalo, numa operação. */
export function buildScrapWrite({
  authorUid,
  authorName,
  ownerUid,
  scrapId,
  text,
  timestamp,
}: {
  authorUid: string;
  authorName: string;
  ownerUid: string;
  scrapId: string;
  text: string;
  timestamp: object;
}): Record<string, unknown> {
  return {
    [`scraps/${ownerUid}/${scrapId}`]: {
      authorUid,
      authorName,
      text: text.trim(),
      createdAt: timestamp,
    },
    [`socialOut/${authorUid}/scraps/${scrapId}`]: { ownerUid },
    [`socialRate/${authorUid}/scrap`]: { at: timestamp, id: scrapId },
  };
}

/**
 * W34: o dono apaga só o recado (a entrada do autor fica solta); o autor
 * apaga também a própria entrada de `socialOut`.
 */
export function buildScrapDeletion({
  myUid,
  ownerUid,
  authorUid,
  scrapId,
}: {
  myUid: string;
  ownerUid: string;
  authorUid: string;
  scrapId: string;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`scraps/${ownerUid}/${scrapId}`]: null,
  };
  if (myUid === authorUid) {
    changes[`socialOut/${myUid}/scraps/${scrapId}`] = null;
  }
  return changes;
}

/** Quem vê "Apagar recado": o dono do perfil e o autor (FR-SOC-004). */
export const canDeleteScrap = (
  scrap: Pick<Scrap, 'authorUid'>,
  ownerUid: string,
  myUid: string,
): boolean => myUid === ownerUid || myUid === scrap.authorUid;

/** "Enviar" fica desativado com o texto vazio ou só com espaços. */
export const canSendScrap = (text: string): boolean => text.trim() !== '';

/** Contador do campo a partir de 90% do limite, ou `null` (design social §4). */
export function scrapCounterText(text: string): string | null {
  return text.length >= SCRAP_MAX_LENGTH * SCRAP_COUNTER_FROM
    ? `${text.length}/${SCRAP_MAX_LENGTH}`
    : null;
}

/** Ainda dentro do intervalo de 10 s desde o último recado (relógio do servidor). */
export const isWithinScrapInterval = (
  lastSentAt: number | null,
  serverNow: number,
): boolean => lastSentAt !== null && serverNow - lastSentAt < SCRAP_INTERVAL_MS;

/** Mais novo primeiro; empate pelo id (mesma ordem da consulta, invertida). */
export function compareScrapsNewestFirst(first: Scrap, second: Scrap): number {
  if (first.createdAt !== second.createdAt) {
    return second.createdAt - first.createdAt;
  }
  if (first.id === second.id) {
    return 0;
  }
  return first.id < second.id ? 1 : -1;
}

/**
 * Lista exibida: a primeira página ao vivo mais as páginas antigas já
 * carregadas, sem repetidos, sem os apagados por mim nesta tela e sem autores
 * bloqueados (nos dois sentidos) ou com conta excluída (BR-SOC-012).
 */
export function visibleScraps({
  livePage,
  olderPages,
  removedIds,
  hiddenAuthorIds,
}: {
  livePage: readonly Scrap[];
  olderPages: readonly Scrap[];
  removedIds: ReadonlySet<string>;
  hiddenAuthorIds: ReadonlySet<string>;
}): Scrap[] {
  const byId = new Map<string, Scrap>();
  [...olderPages, ...livePage].forEach(scrap => byId.set(scrap.id, scrap));
  return [...byId.values()]
    .filter(
      scrap =>
        !removedIds.has(scrap.id) && !hiddenAuthorIds.has(scrap.authorUid),
    )
    .sort(compareScrapsNewestFirst);
}

/**
 * Recados que chegaram ao vivo depois da primeira carga (tag "Novo", BR-SOC-013):
 * os da página ao vivo mais novos que o mais novo da primeira carga.
 */
export function arrivedScrapIds(
  livePage: readonly Scrap[],
  newestAtFirstLoad: number | null,
): Set<string> {
  if (newestAtFirstLoad === null) {
    return new Set();
  }
  return new Set(
    livePage
      .filter(scrap => scrap.createdAt > newestAtFirstLoad)
      .map(scrap => scrap.id),
  );
}

/** O mais novo de uma página (horário do servidor), ou `null` vazia. */
export const newestCreatedAt = (page: readonly Scrap[]): number | null =>
  page.reduce<number | null>(
    (newest, scrap) =>
      newest === null || scrap.createdAt > newest ? scrap.createdAt : newest,
    null,
  );

/** Leitura do leitor de tela de um recado (design social §10). */
export const scrapAccessibilityLabel = (
  authorName: string,
  dateText: string,
  text: string,
) => `Recado de ${authorName}, ${dateText}: ${text}`;

/** Como o autor aparece no item (FR-SOC-004, 8A). */
export type ScrapAuthorDisplay = {
  name: string;
  photo?: string;
  /** Contato: nome em `primary` e o toque abre o perfil dele. */
  isContact: boolean;
};

/**
 * Contato: nome e foto do perfil público (ou a cópia, enquanto não chega).
 * Eu e quem não é contato: o nome copiado no recado, com iniciais.
 */
export function scrapAuthorDisplay(
  scrap: Pick<Scrap, 'authorUid' | 'authorName'>,
  {
    myUid,
    contactIds,
    people,
  }: {
    myUid: string;
    contactIds: ReadonlySet<string>;
    people: ReadonlyMap<string, { name: string; photo?: string }>;
  },
): ScrapAuthorDisplay {
  const isContact =
    scrap.authorUid !== myUid && contactIds.has(scrap.authorUid);
  const person = people.get(scrap.authorUid);
  if (scrap.authorUid === myUid || isContact) {
    return {
      name: person?.name ?? scrap.authorName,
      photo: person?.photo,
      isContact,
    };
  }
  return { name: scrap.authorName, isContact: false };
}

/** Recados que chegaram ao vivo e ainda não passaram pela tela (pílula, design social §4). */
export const unseenArrivedIds = (
  arrivedIds: ReadonlySet<string>,
  seenIds: ReadonlySet<string>,
): string[] => [...arrivedIds].filter(scrapId => !seenIds.has(scrapId));

/** Anúncio único e educado do leitor de tela (design social §4, item 7). */
export const newScrapAnnouncement = (authorName: string) =>
  `Novo recado de ${authorName}`;
