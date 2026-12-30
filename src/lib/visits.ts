// Visitantes recentes (STEP-SOC-08, FR-SOC-014, BR-SOC-010, write-sets
// W44–W47 e A42): regras puras das gravações, da lista e dos textos.
import { calendarDaysAgo, formatSocialDate, formatTime } from './dates';

/** Uma visita ao meu perfil (`visits/me/{visitorUid}`), com o uid da chave. */
export type Visit = { visitorUid: string; visitedAt: number };

/** Uma visita que fiz (`socialOut/me/visits/{ownerUid}` + `visits/{ownerUid}/me`). */
export type MadeVisit = { ownerUid: string; visitedAt: number | null };

/** No máximo 1 visita por visitante por perfil a cada 1 hora (BR-SOC-010). */
export const VISIT_INTERVAL_MS = 3600000;
/** As visitas valem por 30 dias (BR-SOC-010, W47). */
export const VISIT_RETENTION_MS = 30 * 24 * 3600000;
/** A lista mostra no máximo as 20 mais recentes (A42). */
export const VISITORS_LIST_LIMIT = 20;
/** O cartão do meu perfil mostra as 3 mais recentes (design social SOC-08). */
export const VISITORS_CARD_COUNT = 3;
/** O visitante confere as visitas que fez uma vez por dia (W47). */
export const MADE_VISITS_CLEANUP_INTERVAL_MS = 24 * 3600000;
/** Prazo das gravações da chave (como a Privacidade do PRS). */
export const VISIT_SETTING_TIMEOUT_MS = 10000;

export const SHARE_VISITS_TITLE = 'Compartilhar minhas visitas';
export const SHARE_VISITS_CONFIRM_TITLE = 'Compartilhar suas visitas?';
export const SHARE_VISITS_CONFIRM_MESSAGE =
  'Suas visitas a perfis de contatos passam a ser mostradas a quem também compartilha. Você verá quem visitou o seu perfil.';
export const SHARE_VISITS_CONFIRM_LABEL = 'Compartilhar';
export const STOP_SHARING_TITLE = 'Parar de compartilhar?';
export const STOP_SHARING_MESSAGE =
  'As visitas que você fez e a sua lista de visitantes serão apagadas.';
export const STOP_SHARING_LABEL = 'Parar e apagar';
export const VISITS_DELETED_MESSAGE = 'Visitas apagadas.';
export const VISITS_RETENTION_NOTE = 'As visitas ficam guardadas por 30 dias.';
export const VISITORS_TITLE = 'Visitantes recentes';
export const NO_VISITS_TEXT = 'Nenhuma visita recente.';
export const SEE_ALL_VISITORS_LABEL = 'Ver todos';
export const VISITORS_FOOTER = 'Mostramos até 20 visitas dos últimos 30 dias.';
export const VISITORS_ERROR_TITLE = 'Não foi possível carregar as visitas';

/** W44: grava só sem visita ou quando a anterior tem 1 hora ou mais (a regra confere). */
export function isVisitDue(
  previousVisitedAt: number | null,
  serverNow: number,
): boolean {
  return (
    previousVisitedAt === null ||
    previousVisitedAt <= serverNow - VISIT_INTERVAL_MS
  );
}

/** W44: a visita e a entrada em `socialOut`, numa operação. */
export function buildVisitWrite({
  visitorUid,
  ownerUid,
  timestamp,
}: {
  visitorUid: string;
  ownerUid: string;
  timestamp: object;
}): Record<string, unknown> {
  return {
    [`visits/${ownerUid}/${visitorUid}`]: { visitedAt: timestamp },
    [`socialOut/${visitorUid}/visits/${ownerUid}`]: true,
  };
}

/** W45: ligar o compartilhamento. */
export const buildShareVisitsWrite = (
  myUid: string,
  timestamp: object,
): Record<string, unknown> => ({
  [`visitSettings/${myUid}`]: { shareVisits: true, updatedAt: timestamp },
});

/**
 * W46: desligar apaga, na mesma operação, a minha lista de visitantes e
 * todas as visitas que fiz (as entradas de `socialOut/me/visits`).
 */
export function buildStopSharingWrite({
  myUid,
  visitedOwnerUids,
  timestamp,
}: {
  myUid: string;
  visitedOwnerUids: readonly string[];
  timestamp: object;
}): Record<string, unknown> {
  const changes: Record<string, unknown> = {
    [`visitSettings/${myUid}`]: { shareVisits: false, updatedAt: timestamp },
    [`visits/${myUid}`]: null,
  };
  visitedOwnerUids
    .filter(ownerUid => ownerUid !== myUid)
    .forEach(ownerUid => {
      changes[`visits/${ownerUid}/${myUid}`] = null;
      changes[`socialOut/${myUid}/visits/${ownerUid}`] = null;
    });
  return changes;
}

const isRecent = (visitedAt: number, now: number) =>
  visitedAt > now - VISIT_RETENTION_MS;

/**
 * A42: as visitas que aparecem, da mais nova para a mais antiga: até 20, dos
 * últimos 30 dias, só de contatos atuais (ex-contatos, bloqueados e contas
 * excluídas não aparecem, BR-SOC-010).
 */
export function visibleVisitors(
  visits: readonly Visit[],
  now: number,
  contactIds: ReadonlySet<string>,
): Visit[] {
  return visits
    .filter(
      visit => isRecent(visit.visitedAt, now) && contactIds.has(visit.visitorUid),
    )
    .sort(
      (firstVisit, secondVisit) => secondVisit.visitedAt - firstVisit.visitedAt,
    )
    .slice(0, VISITORS_LIST_LIMIT);
}

/**
 * W47 (dono): visitas a apagar da minha lista, as de mais de 30 dias e, com
 * os contatos já lidos (`contactIds` não nulo), as de quem não é contato.
 */
export function staleVisitorUids(
  visits: readonly Visit[],
  now: number,
  contactIds: ReadonlySet<string> | null,
): string[] {
  return visits
    .filter(
      visit =>
        !isRecent(visit.visitedAt, now) ||
        (contactIds !== null && !contactIds.has(visit.visitorUid)),
    )
    .map(visit => visit.visitorUid);
}

/** W47 (dono): apaga as visitas da minha lista, numa operação. */
export function buildVisitorsCleanup(
  myUid: string,
  visitorUids: readonly string[],
): Record<string, unknown> {
  return Object.fromEntries(
    visitorUids.map(visitorUid => [`visits/${myUid}/${visitorUid}`, null]),
  );
}

/**
 * W47 (visitante): visita de mais de 30 dias sai com a entrada; visita que
 * não existe mais deixa só a entrada solta, que sai sozinha.
 */
export function buildMadeVisitsCleanup(
  myUid: string,
  madeVisits: readonly MadeVisit[],
  now: number,
): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  madeVisits.forEach(({ ownerUid, visitedAt }) => {
    if (visitedAt === null) {
      changes[`socialOut/${myUid}/visits/${ownerUid}`] = null;
    } else if (!isRecent(visitedAt, now)) {
      changes[`visits/${ownerUid}/${myUid}`] = null;
      changes[`socialOut/${myUid}/visits/${ownerUid}`] = null;
    }
  });
  return changes;
}

/** Data e hora da visita (design social SOC-08): "Hoje, 08:15", "24 de dez., 14:40". */
export function formatVisitDate(visitedAt: number, now: number): string {
  const date = formatSocialDate(visitedAt, now);
  return calendarDaysAgo(visitedAt, now) <= 1
    ? date
    : `${date}, ${formatTime(visitedAt)}`;
}

/** Rodapé do grupo Privacidade com a nota das visitas. */
export const privacyFooterWithVisits = (footer: string): string =>
  `${footer} ${VISITS_RETENTION_NOTE}`;
