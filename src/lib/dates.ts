// Formatação de datas e horas no fuso do aparelho (FR-UNR-003, S-UNR-1).

const pad = (value: number) => String(value).padStart(2, '0');

/** Hora da mensagem: "14:05". */
export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Data completa: "05/11/2026". */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

/** Data completa para o leitor de tela: "5 de novembro de 2026". */
export function formatSpokenDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getDate()} de ${
    MONTHS[date.getMonth()]
  } de ${date.getFullYear()}`;
}

/** `true` quando os dois instantes caem no mesmo dia do calendário local. */
export function isSameDay(a: number, b: number): boolean {
  const dateA = new Date(a);
  const dateB = new Date(b);
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

/** Rótulo do separador de data do chat: "Hoje", "Ontem" ou "dd/MM/aaaa". */
export function formatDayLabel(timestamp: number, now: number): string {
  if (isSameDay(timestamp, now)) {
    return 'Hoje';
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(timestamp, yesterday.getTime())) {
    return 'Ontem';
  }
  return formatDate(timestamp);
}

/** Dias da semana em pt-BR, minúsculos e sem "-feira" (BR-UNR-004). */
const WEEKDAYS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
] as const;

const startOfDay = (timestamp: number) => {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

/**
 * Dias de calendário local entre o instante e `now` (0 = hoje). Um instante no
 * futuro (relógio do aparelho atrasado) conta como hoje.
 */
export function calendarDaysAgo(timestamp: number, now: number): number {
  const from = startOfDay(timestamp);
  const to = startOfDay(now);
  // Arredonda porque um dia com troca de horário de verão não tem 24 h.
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  return Math.max(0, days);
}

/** Dia da semana do instante: "terça" (BR-UNR-004). */
export const weekday = (timestamp: number) =>
  WEEKDAYS[new Date(timestamp).getDay()];

/** Data da última mensagem na lista: "14:05", "Ontem", "terça" ou "05/11/2026". */
export function formatListDate(timestamp: number, now: number): string {
  const days = calendarDaysAgo(timestamp, now);
  if (days === 0) {
    return formatTime(timestamp);
  }
  if (days === 1) {
    return 'Ontem';
  }
  if (days <= 6) {
    return weekday(timestamp) ?? formatDate(timestamp);
  }
  return formatDate(timestamp);
}

/** A mesma data, para o leitor de tela: "às 14:05", "ontem", "na terça", "em 05/11/2026". */
export function formatSpokenListDate(timestamp: number, now: number): string {
  const days = calendarDaysAgo(timestamp, now);
  if (days === 0) {
    return `às ${formatTime(timestamp)}`;
  }
  if (days === 1) {
    return 'ontem';
  }
  const day = weekday(timestamp);
  if (days <= 6 && day !== undefined) {
    // "no domingo" / "no sábado"; os outros dias são femininos.
    const article = day === 'domingo' || day === 'sábado' ? 'no' : 'na';
    return `${article} ${day}`;
  }
  return `em ${formatDate(timestamp)}`;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const countLabel = (count: number, singular: string, plural: string) =>
  `há ${count} ${count === 1 ? singular : plural}`;

/**
 * Tempo decorrido desde o instante: "agora", "há 5 minutos", "há 1 hora",
 * "há 2 dias" (data relativa dos pedidos, screens.md §6). Um instante no
 * futuro (relógio do aparelho atrasado) conta como "agora".
 */
export function formatTimeAgo(timestamp: number, now: number): string {
  const elapsed = now - timestamp;
  if (elapsed < MINUTE_MS) {
    return 'agora';
  }
  if (elapsed < HOUR_MS) {
    return countLabel(Math.floor(elapsed / MINUTE_MS), 'minuto', 'minutos');
  }
  if (elapsed < DAY_MS) {
    return countLabel(Math.floor(elapsed / HOUR_MS), 'hora', 'horas');
  }
  return countLabel(Math.floor(elapsed / DAY_MS), 'dia', 'dias');
}

/**
 * Data de um item social (design social §4): "Hoje, 10:12", "Ontem, 21:40",
 * "12 de dez." e, de outro ano, "12 de dez. de 2025".
 */
export function formatSocialDate(timestamp: number, now: number): string {
  const days = calendarDaysAgo(timestamp, now);
  if (days === 0) {
    return `Hoje, ${formatTime(timestamp)}`;
  }
  if (days === 1) {
    return `Ontem, ${formatTime(timestamp)}`;
  }
  const date = new Date(timestamp);
  const month = MONTHS[date.getMonth()] ?? '';
  const dayAndMonth = `${date.getDate()} de ${month.slice(0, 3)}.`;
  return date.getFullYear() === new Date(now).getFullYear()
    ? dayAndMonth
    : `${dayAndMonth} de ${date.getFullYear()}`;
}
